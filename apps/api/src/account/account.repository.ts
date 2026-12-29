import { Injectable } from "@nestjs/common";
import { isDeadlockError } from "../common/db-error.js";
import { PrismaService } from "../prisma/prisma.service.js";

const MAX_ATTEMPTS = 3;
// 링크가 많은 계정도 한 트랜잭션에서 지운다(Prisma 기본 5초보다 길게)
const TRANSACTION_TIMEOUT_MS = 30_000;

@Injectable()
export class AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  // FEAT-019 AC-07. 이미 탈퇴한 계정이면 null
  async withdrawalSummary(
    userId: string,
  ): Promise<{ bookmarkCount: number; publicationCount: number } | null> {
    const [user, publicationCount] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { _count: { select: { bookmarks: true } } },
      }),
      this.prisma.publication.count({
        where: {
          isActive: true,
          bucket: { workspace: { ownerUserId: userId } },
        },
      }),
    ]);
    if (!user) return null;
    return { bookmarkCount: user._count.bookmarks, publicationCount };
  }

  // ADR-026. 지운 링크의 썸네일 파일 키를 돌려준다(파일은 부른 쪽이 지운다). 이미 탈퇴한 계정이면 null.
  // 링크 저장·태그 붙이기와 잠금 순서가 엇갈리면 PostgreSQL이 한쪽을 되돌리므로 다시 시도한다
  async deleteUser(userId: string): Promise<string[] | null> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.deleteUserOnce(userId);
      } catch (error) {
        if (attempt >= MAX_ATTEMPTS || !isDeadlockError(error)) throw error;
      }
    }
  }

  private deleteUserOnce(userId: string): Promise<string[] | null> {
    return this.prisma.$transaction(
      async (tx) => {
        // 사용자 행을 먼저 잠가 그사이 새 링크가 끼어들지 못하게 한다(저장은 FK 확인에서 기다렸다가 실패한다)
        const [user] = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
        if (!user) return null;
        const rows = await tx.$queryRaw<{ thumbnail_key: string | null }[]>`
          DELETE FROM bookmarks WHERE user_id = ${userId}::uuid
          RETURNING thumbnail_key`;
        // 나머지(비밀번호·세션·소셜 연결·카테고리·태그·버킷·공유 페이지)는 FK CASCADE
        await tx.user.delete({ where: { id: userId }, select: { id: true } });
        return rows.flatMap((r) => (r.thumbnail_key ? [r.thumbnail_key] : []));
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  }
}
