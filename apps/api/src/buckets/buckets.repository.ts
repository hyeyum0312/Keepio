import { Injectable } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import {
  PUBLICATION_SELECT,
  type PublicationRecord,
} from "../publications/publication-record.js";
import {
  BOOKMARK_RECORD_SELECT,
  type BookmarkRecord,
  toBookmarkRecord,
} from "../bookmarks/bookmarks.repository.js";

export type BucketRecord = {
  id: string;
  title: string;
  description: string | null;
  coverArt: number | null;
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
  // FEAT-018. 공유 페이지를 만든 적이 없으면 null(껐으면 isActive=false)
  publication: PublicationRecord | null;
};

export type BucketItemRecord = {
  bookmark: BookmarkRecord;
  position: number;
  note: string | null;
  addedAt: Date;
};

const BUCKET_SELECT = {
  id: true,
  title: true,
  description: true,
  coverArt: true,
  createdAt: true,
  updatedAt: true,
  publication: { select: PUBLICATION_SELECT },
  // AC-02. 휴지통에 없는 링크만 센다
  _count: { select: { items: { where: { bookmark: { deletedAt: null } } } } },
} as const satisfies Prisma.BucketSelect;

type BucketRow = Prisma.BucketGetPayload<{ select: typeof BUCKET_SELECT }>;

function toBucket(row: BucketRow): BucketRecord {
  const { _count, ...rest } = row;
  return { ...rest, itemCount: _count.items };
}

type Tx = Prisma.TransactionClient;

// 넣기·빼기·순서 중 생긴 문제. 트랜잭션을 되돌리고 서비스가 API 오류로 바꾼다
export class BucketMissingError extends Error {}
export class BookmarkMissingError extends Error {}
export class BucketItemMissingError extends Error {}
export class BucketItemLimitError extends Error {}
export class BucketLimitError extends Error {}
export class BucketOrderConflictError extends Error {}

@Injectable()
export class BucketsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // AC-01·ADR-023. 가입 때 만들지만, 그 전에 만든 테스트 사용자 등 없는 경우를 대비해 없으면 만든다(부분 UNIQUE가 최종 권위)
  async personalWorkspaceId(userId: string): Promise<string> {
    const found = await this.prisma.workspace.findFirst({
      where: { ownerUserId: userId, kind: "personal" },
      select: { id: true },
    });
    if (found) return found.id;
    await this.prisma.$executeRaw`
      INSERT INTO workspaces (owner_user_id, kind, name)
      VALUES (${userId}::uuid, 'personal', '내 워크스페이스')
      ON CONFLICT (owner_user_id) WHERE kind = 'personal' DO NOTHING`;
    const created = await this.prisma.workspace.findFirstOrThrow({
      where: { ownerUserId: userId, kind: "personal" },
      select: { id: true },
    });
    return created.id;
  }

  async list(
    userId: string,
    orderBy: "updated" | "created",
  ): Promise<BucketRecord[]> {
    const rows = await this.prisma.bucket.findMany({
      where: { workspace: { ownerUserId: userId } },
      orderBy:
        orderBy === "updated"
          ? [{ updatedAt: "desc" }, { id: "desc" }]
          : [{ createdAt: "desc" }, { id: "desc" }],
      select: BUCKET_SELECT,
    });
    return rows.map(toBucket);
  }

  // AC-10. 고른 링크 중 버킷마다 이미 들어 있는 수(휴지통 링크 포함 — 넣기에서도 건너뛰는 기준과 같다)
  async containsCounts(
    userId: string,
    bookmarkIds: string[],
  ): Promise<Map<string, number>> {
    const rows = await this.prisma.bucketItem.groupBy({
      by: ["bucketId"],
      where: {
        bookmarkId: { in: bookmarkIds },
        bucket: { workspace: { ownerUserId: userId } },
      },
      _count: { _all: true },
    });
    return new Map(rows.map((r) => [r.bucketId, r._count._all]));
  }

  async findOwned(userId: string, id: string): Promise<BucketRecord | null> {
    const row = await this.prisma.bucket.findFirst({
      where: { id, workspace: { ownerUserId: userId } },
      select: BUCKET_SELECT,
    });
    return row ? toBucket(row) : null;
  }

  // FEAT-018 AC-05. 공유 페이지에 보일 메모 수(휴지통·링크가 아닌 항목 제외)
  noteCount(bucketId: string): Promise<number> {
    return this.prisma.bucketItem.count({
      where: {
        bucketId,
        note: { not: null },
        bookmark: { deletedAt: null, kind: "link" },
      },
    });
  }

  // AC-03. 같은 워크스페이스의 동시 만들기가 한도를 넘지 않도록 워크스페이스 행을 잠그고 센다
  async create(
    workspaceId: string,
    data: { title: string; description: string | null },
    limit: number,
  ): Promise<BucketRecord> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM workspaces WHERE id = ${workspaceId}::uuid FOR UPDATE`;
      const count = await tx.bucket.count({ where: { workspaceId } });
      if (count >= limit) throw new BucketLimitError();
      const row = await tx.bucket.create({
        data: { workspaceId, ...data },
        select: BUCKET_SELECT,
      });
      return toBucket(row);
    });
  }

  async update(
    userId: string,
    id: string,
    data: {
      title?: string;
      description?: string | null;
      coverArt?: number | null;
    },
  ): Promise<BucketRecord | null> {
    const { count } = await this.prisma.bucket.updateMany({
      where: { id, workspace: { ownerUserId: userId } },
      data: { ...data, updatedAt: new Date() },
    });
    return count === 1 ? this.findOwned(userId, id) : null;
  }

  // AC-05. 연결 행(순서·버킷 메모)은 FK CASCADE로 함께 지워진다. 링크는 그대로
  async remove(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.bucket.deleteMany({
      where: { id, workspace: { ownerUserId: userId } },
    });
    return count === 1;
  }

  // AC-12. 휴지통에 없는 링크만. 정렬은 서비스가 정한다
  async listItems(bucketId: string): Promise<BucketItemRecord[]> {
    const rows = await this.prisma.bucketItem.findMany({
      where: { bucketId, bookmark: { deletedAt: null } },
      select: {
        position: true,
        note: true,
        createdAt: true,
        bookmark: { select: BOOKMARK_RECORD_SELECT },
      },
    });
    return rows.map((row) => ({
      bookmark: toBookmarkRecord(row.bookmark),
      position: row.position,
      note: row.note,
      addedAt: row.createdAt,
    }));
  }

  // AC-07·08. 버킷 행을 잠그고(동시 넣기·순서 바꾸기) 없는 링크만 맨 뒤에 붙인다. 하나라도 안 되면 아무것도 넣지 않는다
  async addItems(
    userId: string,
    bucketIds: string[],
    bookmarkIds: string[],
    limit: number,
  ): Promise<{ bucketId: string; addedCount: number; skippedCount: number }[]> {
    return this.prisma.$transaction(async (tx) => {
      await lockOwnedBuckets(tx, userId, bucketIds);
      const owned = await tx.bookmark.count({
        where: { id: { in: bookmarkIds }, userId, deletedAt: null },
      });
      if (owned !== bookmarkIds.length) throw new BookmarkMissingError();

      const plans: { bucketId: string; toAdd: string[]; start: number }[] = [];
      for (const bucketId of bucketIds) {
        const existing = await tx.bucketItem.findMany({
          where: { bucketId },
          select: { bookmarkId: true, position: true },
        });
        const present = new Set(existing.map((e) => e.bookmarkId));
        const toAdd = bookmarkIds.filter((id) => !present.has(id));
        if (existing.length + toAdd.length > limit) {
          throw new BucketItemLimitError();
        }
        const max = existing.reduce((m, e) => Math.max(m, e.position), -1);
        plans.push({ bucketId, toAdd, start: max + 1 });
      }

      const now = new Date();
      for (const plan of plans) {
        if (plan.toAdd.length === 0) continue;
        await tx.bucketItem.createMany({
          data: plan.toAdd.map((bookmarkId, i) => ({
            bucketId: plan.bucketId,
            bookmarkId,
            position: plan.start + i,
          })),
        });
        await tx.bucket.update({
          where: { id: plan.bucketId },
          data: { updatedAt: now },
          select: { id: true },
        });
      }
      return plans.map((plan) => ({
        bucketId: plan.bucketId,
        addedCount: plan.toAdd.length,
        skippedCount: bookmarkIds.length - plan.toAdd.length,
      }));
    });
  }

  // AC-09. 연결 행만 지운다. 이 버킷에 없는 링크가 섞이면 아무것도 지우지 않는다
  async removeItems(
    userId: string,
    bucketId: string,
    bookmarkIds: string[],
  ): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      await lockOwnedBuckets(tx, userId, [bucketId]);
      const { count } = await tx.bucketItem.deleteMany({
        where: { bucketId, bookmarkId: { in: bookmarkIds } },
      });
      if (count !== bookmarkIds.length) throw new BucketItemMissingError();
      await tx.bucket.update({
        where: { id: bucketId },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
      return count;
    });
  }

  // AC-14. 보이는 링크 전부를 새 순서로 0부터 다시 매기고, 휴지통 링크의 연결 행은 그 뒤에 원래 상대 순서로 둔다
  async reorder(
    userId: string,
    bucketId: string,
    bookmarkIds: string[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockOwnedBuckets(tx, userId, [bucketId]);
      const rows = await tx.bucketItem.findMany({
        where: { bucketId },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: { bookmarkId: true, bookmark: { select: { deletedAt: true } } },
      });
      const active = rows.filter((r) => r.bookmark.deletedAt === null);
      const activeIds = new Set(active.map((r) => r.bookmarkId));
      if (
        active.length !== bookmarkIds.length ||
        !bookmarkIds.every((id) => activeIds.has(id))
      ) {
        throw new BucketOrderConflictError();
      }
      const trashed = rows
        .filter((r) => r.bookmark.deletedAt !== null)
        .map((r) => r.bookmarkId);
      const ordered = [...bookmarkIds, ...trashed];
      const positions = ordered.map((_, i) => i);
      await tx.$executeRaw`
        UPDATE bucket_items AS bi
        SET position = v.pos, updated_at = now()
        FROM unnest(${ordered}::uuid[], ${positions}::int[]) AS v(id, pos)
        WHERE bi.bucket_id = ${bucketId}::uuid AND bi.bookmark_id = v.id`;
      await tx.bucket.update({
        where: { id: bucketId },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
    });
  }

  // AC-15. 이 버킷에 없는 링크면 null
  async setNote(
    userId: string,
    bucketId: string,
    bookmarkId: string,
    note: string | null,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await lockOwnedBuckets(tx, userId, [bucketId]);
      const { count } = await tx.bucketItem.updateMany({
        where: { bucketId, bookmarkId },
        data: { note },
      });
      if (count === 0) return false;
      await tx.bucket.update({
        where: { id: bucketId },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
      return true;
    });
  }
}

// 본인 버킷만 잠근다. ID 순으로 잠가 여러 버킷을 동시에 다루는 요청끼리 교착되지 않게 한다
async function lockOwnedBuckets(
  tx: Tx,
  userId: string,
  bucketIds: string[],
): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT b.id FROM buckets b
    JOIN workspaces w ON w.id = b.workspace_id
    WHERE b.id = ANY(${bucketIds}::uuid[]) AND w.owner_user_id = ${userId}::uuid
    ORDER BY b.id
    FOR UPDATE OF b`;
  if (rows.length !== bucketIds.length) throw new BucketMissingError();
}
