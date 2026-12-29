import { Injectable } from "@nestjs/common";
import {
  BOOKMARK_RECORD_SELECT,
  type BookmarkRecord,
  toBookmarkRecord,
} from "../bookmarks/bookmarks.repository.js";
import { PrismaService } from "../prisma/prisma.service.js";

export type CategoryChoice = { bookmarkId: string; categoryId: string };

export class ChosenCategoryMissingError extends Error {}

@Injectable()
export class AiOrganizeRepository {
  constructor(private readonly prisma: PrismaService) {}

  // AC-03. 최근 저장 순(목록과 같은 순서)
  async listUncategorized(
    userId: string,
    limit: number,
  ): Promise<{ items: BookmarkRecord[]; total: number }> {
    const where = { userId, deletedAt: null, categoryId: null };
    const [rows, total] = await Promise.all([
      this.prisma.bookmark.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit,
        select: BOOKMARK_RECORD_SELECT,
      }),
      this.prisma.bookmark.count({ where }),
    ]);
    return { items: rows.map(toBookmarkRecord), total };
  }

  // AC-05. 호스트마다 카테고리별 링크 수. 호스트를 뽑는 규칙은 lib/site-host.ts와 같다
  async countByHost(
    userId: string,
    hosts: string[],
  ): Promise<{ host: string; categoryId: string; count: number }[]> {
    if (hosts.length === 0) return [];
    return this.prisma.$queryRaw`
      SELECT host, category_id AS "categoryId", count(*)::int AS count
      FROM (
        SELECT category_id,
          regexp_replace(
            substring(normalized_url from '^https?://(?:[^/?#@]*@)?([^/?#:]+)'),
            '^(www|m)\\.', ''
          ) AS host
        FROM bookmarks
        WHERE user_id = ${userId}::uuid AND deleted_at IS NULL
          AND category_id IS NOT NULL AND kind = 'link'
      ) AS saved
      WHERE host = ANY(${hosts})
      GROUP BY host, category_id`;
  }

  async usedCount(userId: string, day: string): Promise<number> {
    const row = await this.prisma.aiUsage.findUnique({
      where: { userId_day: { userId, day: new Date(day) } },
      select: { count: true },
    });
    return row?.count ?? 0;
  }

  async totalUsed(day: string): Promise<number> {
    const { _sum } = await this.prisma.aiUsage.aggregate({
      where: { day: new Date(day) },
      _sum: { count: true },
    });
    return _sum.count ?? 0;
  }

  // AC-10. 한 문장으로 올려 동시에 눌러도 한도를 넘지 않는다. 다 썼으면 null, 아니면 이번까지 쓴 횟수
  async use(
    userId: string,
    day: string,
    limit: number,
  ): Promise<number | null> {
    const rows = await this.prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO ai_usages (user_id, day, count)
      VALUES (${userId}::uuid, ${day}::date, 1)
      ON CONFLICT (user_id, day) DO UPDATE SET count = ai_usages.count + 1
        WHERE ai_usages.count < ${limit}
      RETURNING count`;
    return rows[0]?.count ?? null;
  }

  // 실패한 호출은 세지 않는다
  async giveBack(userId: string, day: string): Promise<void> {
    await this.prisma.aiUsage.updateMany({
      where: { userId, day: new Date(day), count: { gt: 0 } },
      data: { count: { decrement: 1 } },
    });
  }

  async deleteUsagesBefore(day: string): Promise<number> {
    const { count } = await this.prisma.aiUsage.deleteMany({
      where: { day: { lt: new Date(day) } },
    });
    return count;
  }

  // AC-08. 아직 미분류인 것만 바꾼다. 삭제와 경합하지 않게 카테고리를 잠근다(BookmarksRepository.bulkCategory와 같다)
  async apply(
    userId: string,
    choices: CategoryChoice[],
  ): Promise<CategoryChoice[]> {
    const categoryIds = [...new Set(choices.map((c) => c.categoryId))];
    return this.prisma.$transaction(async (tx) => {
      const owned = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM categories
        WHERE id = ANY(${categoryIds}::uuid[]) AND user_id = ${userId}::uuid
        ORDER BY id
        FOR KEY SHARE`;
      if (owned.length !== categoryIds.length) {
        throw new ChosenCategoryMissingError();
      }
      return tx.$queryRaw<CategoryChoice[]>`
        UPDATE bookmarks AS b
        SET category_id = v.category_id, updated_at = now()
        FROM unnest(
          ${choices.map((c) => c.bookmarkId)}::uuid[],
          ${choices.map((c) => c.categoryId)}::uuid[]
        ) AS v(id, category_id)
        WHERE b.id = v.id AND b.user_id = ${userId}::uuid
          AND b.deleted_at IS NULL AND b.category_id IS NULL
        RETURNING b.id AS "bookmarkId", b.category_id AS "categoryId"`;
    });
  }

  // AC-09. 그때 넣은 카테고리 그대로인 것만 미분류로 돌린다
  async undo(userId: string, choices: CategoryChoice[]): Promise<number> {
    return this.prisma.$executeRaw`
      UPDATE bookmarks AS b
      SET category_id = NULL, updated_at = now()
      FROM unnest(
        ${choices.map((c) => c.bookmarkId)}::uuid[],
        ${choices.map((c) => c.categoryId)}::uuid[]
      ) AS v(id, category_id)
      WHERE b.id = v.id AND b.user_id = ${userId}::uuid
        AND b.deleted_at IS NULL AND b.category_id = v.category_id`;
  }
}
