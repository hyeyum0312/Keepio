import { Injectable } from "@nestjs/common";
import type {
  BookmarkKind,
  Prisma,
  ThumbnailSource,
  ThumbnailStatus,
} from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type { Cursor } from "./lib/cursor.js";
import { MAX_TAGS_PER_USER, type TagName } from "./lib/normalize-tag.js";

export type BookmarkRecord = {
  id: string;
  // FEAT-014, ADR-020. 주소는 link에만, 본문은 memo에만 있다
  kind: BookmarkKind;
  originalUrl: string | null;
  normalizedUrl: string | null;
  body: string | null;
  createdAt: Date;
  deletedAt: Date | null;
  // FEAT-010
  title: string | null;
  pageTitle: string | null;
  thumbnailKey: string | null;
  thumbnailStatus: ThumbnailStatus;
  thumbnailSource: ThumbnailSource | null;
  // FEAT-010 AC-11. og:image 원본 주소
  thumbnailSourceUrl: string | null;
  // FEAT-010 AC-15. 사이트 아이콘 주소
  faviconUrl: string | null;
  // FEAT-010 AC-19. 리다이렉트를 따라간 마지막 주소(짧은 주소 등). 응답에는 넣지 않고 표시 제목에만 쓴다
  resolvedUrl: string | null;
  // FEAT-008. 링크당 0~1개. null = 미분류. 이름까지 함께 준다(AC-16)
  categoryId: string | null;
  category: { id: string; name: string } | null;
  tags: { id: string; name: string }[];
  // FEAT-015. ★을 켠 시각(null = 즐겨찾기 아님)
  favoritedAt: Date | null;
  // FEAT-016 AC-11. 이 링크가 들어 있는 버킷(이름순)
  buckets: { id: string; title: string }[];
};

// 사용자 태그 상한(500)을 넘기면 트랜잭션을 되돌리고 서비스가 422로 바꾼다
export class TagLimitExceededError extends Error {
  constructor() {
    super("tag limit exceeded");
    this.name = "TagLimitExceededError";
  }
}

export class BulkCategoryTargetMissingError extends Error {}
export class BulkCategoryMissingError extends Error {}

export const BOOKMARK_RECORD_SELECT = {
  id: true,
  kind: true,
  originalUrl: true,
  normalizedUrl: true,
  body: true,
  createdAt: true,
  deletedAt: true,
  title: true,
  pageTitle: true,
  thumbnailKey: true,
  thumbnailStatus: true,
  thumbnailSource: true,
  thumbnailSourceUrl: true,
  faviconUrl: true,
  resolvedUrl: true,
  categoryId: true,
  category: { select: { id: true, name: true } },
  favoritedAt: true,
  tags: { select: { tag: { select: { id: true, name: true } } } },
  // FEAT-016 AC-11. 연결은 본인 버킷에만 생긴다(넣을 때 링크·버킷 소유를 함께 확인)
  bucketItems: { select: { bucket: { select: { id: true, title: true } } } },
} as const satisfies Prisma.BookmarkSelect;

const RECORD_SELECT = BOOKMARK_RECORD_SELECT;

export type BookmarkRow = Prisma.BookmarkGetPayload<{
  select: typeof BOOKMARK_RECORD_SELECT;
}>;
type Row = BookmarkRow;

const titleCollator = new Intl.Collator("ko");

// 태그는 이름의 유니코드 순서(영문·숫자 → 한글)로 준다. DB 정렬은 collation에 따라 달라져(로컬·CI·운영) 쓰지 않는다
function byName(a: { name: string }, b: { name: string }) {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

export function toBookmarkRecord(row: Row): BookmarkRecord {
  const { bucketItems, ...rest } = row;
  return {
    ...rest,
    tags: row.tags.map((t) => t.tag).sort(byName),
    buckets: bucketItems
      .map((item) => item.bucket)
      .sort((a, b) => titleCollator.compare(a.title, b.title)),
  };
}

const toRecord = toBookmarkRecord;

function toRecordOrNull(row: Row | null): BookmarkRecord | null {
  return row ? toRecord(row) : null;
}

type Tx = Prisma.TransactionClient;

@Injectable()
export class BookmarksRepository {
  constructor(private readonly prisma: PrismaService) {}

  async bulkCategory(
    userId: string,
    ids: string[],
    categoryId: string,
  ): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      // 삭제와 경합해도 FK 오류가 아닌 404/성공 중 하나로 끝나도록 대상 카테고리를 잠근다.
      const category = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM categories
        WHERE id = ${categoryId}::uuid AND user_id = ${userId}::uuid
        FOR KEY SHARE
      `;
      if (category.length === 0) throw new BulkCategoryMissingError();
      const { count } = await tx.bookmark.updateMany({
        where: { id: { in: ids }, userId, deletedAt: null },
        data: { categoryId, updatedAt: new Date() },
      });
      if (count !== ids.length) throw new BulkCategoryTargetMissingError();
      return count;
    });
  }

  // 활성 행이 있으면 그것을, 없으면 가장 최근에 삭제된 행을 준다
  async findLatestByUrl(
    userId: string,
    normalizedUrl: string,
  ): Promise<BookmarkRecord | null> {
    return toRecordOrNull(
      await this.prisma.bookmark.findFirst({
        where: { userId, normalizedUrl },
        orderBy: { deletedAt: { sort: "desc", nulls: "first" } },
        select: RECORD_SELECT,
      }),
    );
  }

  async findActiveByUrl(
    userId: string,
    normalizedUrl: string,
  ): Promise<BookmarkRecord | null> {
    return toRecordOrNull(
      await this.prisma.bookmark.findFirst({
        where: { userId, normalizedUrl, deletedAt: null },
        select: RECORD_SELECT,
      }),
    );
  }

  // ADR-017: 휴지통의 같은 링크를 영구 삭제하고, 지운 행의 썸네일 키를 돌려준다(파일은 부른 쪽이 지운다).
  // 태그 연결은 FK cascade로 함께 지워진다
  async purgeDeletedByUrl(
    userId: string,
    normalizedUrl: string,
  ): Promise<string[]> {
    const rows = await this.prisma.bookmark.findMany({
      where: { userId, normalizedUrl, deletedAt: { not: null } },
      select: { id: true, thumbnailKey: true },
    });
    if (rows.length === 0) return [];
    await this.prisma.bookmark.deleteMany({
      where: { userId, id: { in: rows.map((r) => r.id) } },
    });
    return rows.flatMap((r) => (r.thumbnailKey ? [r.thumbnailKey] : []));
  }

  // FEAT-002 AC-14, ADR-022. 휴지통을 비우고 지운 행 수와 썸네일 키를 돌려준다(파일은 부른 쪽이 지운다).
  // 한 문장으로 지워, 그 사이 복구된 행(과 그 썸네일 파일)은 건드리지 않는다. 태그 연결은 FK cascade
  async purgeTrash(
    userId: string,
  ): Promise<{ count: number; thumbnailKeys: string[] }> {
    const rows = await this.prisma.$queryRaw<
      { thumbnail_key: string | null }[]
    >`
      DELETE FROM bookmarks
      WHERE user_id = ${userId}::uuid AND deleted_at IS NOT NULL
      RETURNING thumbnail_key
    `;
    return {
      count: rows.length,
      thumbnailKeys: rows.flatMap((r) =>
        r.thumbnail_key ? [r.thumbnail_key] : [],
      ),
    };
  }

  // 활성 행과 충돌하면 아무것도 넣지 않고 null. 동시 요청의 승자는 부분 UNIQUE 인덱스가 정한다.
  // Prisma create는 충돌마다 DB 오류를 낸다(동시 100회면 99건). ON CONFLICT … WHERE는 Prisma API로 표현되지 않아 SQL로 쓴다
  // FEAT-010: 새 행이면 같은 트랜잭션에서 제목·태그를 붙이고 썸네일 상태는 pending으로 시작한다.
  // 태그 상한을 넘으면 북마크까지 되돌린다(TagLimitExceededError)
  async insertIfAbsent(
    userId: string,
    originalUrl: string,
    normalizedUrl: string,
    meta: {
      title: string | null;
      tags: TagName[];
      categoryId?: string | null;
    } = { title: null, tags: [] },
  ): Promise<BookmarkRecord | null> {
    const id = await this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        INSERT INTO bookmarks (user_id, original_url, normalized_url, title, category_id, thumbnail_status)
        VALUES (${userId}::uuid, ${originalUrl}, ${normalizedUrl}, ${meta.title}, ${meta.categoryId ?? null}::uuid, 'pending')
        ON CONFLICT (user_id, normalized_url) WHERE deleted_at IS NULL DO NOTHING
        RETURNING id`;
      const inserted = rows[0]?.id;
      if (inserted && meta.tags.length > 0) {
        await attachTags(tx, userId, inserted, meta.tags);
      }
      return inserted ?? null;
    });
    return id ? this.findOwned(userId, id) : null;
  }

  // FEAT-014 AC-03·04. 주소가 없어 중복을 보지 않는다. 이미지는 파일이 올라올 때까지 pending
  async insertWithoutUrl(
    userId: string,
    item: { kind: "memo"; body: string } | { kind: "image" },
    meta: { title: string | null; tags: TagName[]; categoryId: string | null },
  ): Promise<BookmarkRecord> {
    const id = await this.prisma.$transaction(async (tx) => {
      const row = await tx.bookmark.create({
        data: {
          userId,
          ...item,
          title: meta.title,
          categoryId: meta.categoryId,
          thumbnailStatus: item.kind === "image" ? "pending" : "failed",
        },
        select: { id: true },
      });
      if (meta.tags.length > 0) await attachTags(tx, userId, row.id, meta.tags);
      return row.id;
    });
    const created = await this.findOwned(userId, id);
    if (!created) throw new Error("Bookmark disappeared after insert");
    return created;
  }

  // FEAT-014 AC-04. 파일이 올라오지 않은 이미지 항목은 보여 줄 것이 없어 휴지통을 거치지 않고 지운다
  async deleteEmptyImage(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.bookmark.deleteMany({
      where: { id, userId, kind: "image", thumbnailKey: null },
    });
    return count === 1;
  }

  // 업로드 중 창을 닫는 등으로 남은 빈 이미지 항목
  async deleteStaleEmptyImages(olderThan: Date): Promise<number> {
    const { count } = await this.prisma.bookmark.deleteMany({
      where: {
        kind: "image",
        thumbnailKey: null,
        createdAt: { lt: olderThan },
      },
    });
    return count;
  }

  // FEAT-010 AC-04·05. 자동 수집 결과. 직접 올린 썸네일은 덮어쓰지 않는다(AC-06). 바뀌었으면 true
  async setAutoThumbnail(id: string, key: string): Promise<boolean> {
    const { count } = await this.prisma.bookmark.updateMany({
      where: { id, thumbnailStatus: "pending", thumbnailSource: null },
      data: {
        thumbnailKey: key,
        thumbnailStatus: "ready",
        thumbnailSource: "auto",
      },
    });
    return count === 1;
  }

  async failPendingThumbnail(id: string): Promise<void> {
    await this.prisma.bookmark.updateMany({
      where: { id, thumbnailStatus: "pending" },
      data: { thumbnailStatus: "failed" },
    });
  }

  // FEAT-010 AC-11. og:image 원본 주소. 처음 받은 값만 둔다
  async setThumbnailSourceUrl(id: string, url: string): Promise<void> {
    await this.prisma.bookmark.updateMany({
      where: { id, thumbnailSourceUrl: null },
      data: { thumbnailSourceUrl: url },
    });
  }

  // FEAT-010 AC-15. 사이트 아이콘 주소. 처음 받은 값만 둔다
  async setFaviconUrl(id: string, url: string): Promise<void> {
    await this.prisma.bookmark.updateMany({
      where: { id, faviconUrl: null },
      data: { faviconUrl: url },
    });
  }

  // FEAT-010 AC-19. 리다이렉트 마지막 주소. 처음 받은 값만 둔다
  async setResolvedUrl(id: string, url: string): Promise<void> {
    await this.prisma.bookmark.updateMany({
      where: { id, resolvedUrl: null },
      data: { resolvedUrl: url },
    });
  }

  // og:title은 처음 받은 값만 둔다
  async setPageTitle(id: string, pageTitle: string): Promise<void> {
    await this.prisma.bookmark.updateMany({
      where: { id, pageTitle: null },
      data: { pageTitle },
    });
  }

  // FEAT-010 AC-06. 활성 북마크만. 이전 파일 키를 돌려줘 서비스가 지운다
  async setUploadedThumbnail(
    userId: string,
    id: string,
    key: string,
  ): Promise<{ previousKey: string | null } | null> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.bookmark.findFirst({
        // 메모는 이미지를 갖지 않는다(ADR-020: 한 항목은 한 종류)
        where: { id, userId, deletedAt: null, kind: { not: "memo" } },
        select: { thumbnailKey: true },
      });
      if (!current) return null;
      await tx.bookmark.update({
        where: { id },
        data: {
          thumbnailKey: key,
          thumbnailStatus: "ready",
          thumbnailSource: "upload",
        },
      });
      return { previousKey: current.thumbnailKey };
    });
  }

  // 서버 재시작으로 끝나지 못한 작업(FEAT-010 영향도). 오래된 pending을 실패로 돌린다
  async failStalePending(olderThan: Date): Promise<number> {
    const { count } = await this.prisma.bookmark.updateMany({
      where: { thumbnailStatus: "pending", createdAt: { lt: olderThan } },
      data: { thumbnailStatus: "failed" },
    });
    return count;
  }

  // 썸네일 파일 요청의 소유 확인은 서명으로 한다. 여기서는 키가 실제로 쓰이는지만 본다
  async isThumbnailInUse(key: string): Promise<boolean> {
    const found = await this.prisma.bookmark.findFirst({
      where: { thumbnailKey: key, deletedAt: null },
      select: { id: true },
    });
    return found !== null;
  }

  // FEAT-002 AC-01·02. limit+1개를 읽어 다음 페이지 여부를 안다. 키셋 조건: (created_at, id) < 커서.
  // FEAT-008 AC-11: 카테고리·미분류 필터는 bookmarks_active_category_idx를 탄다(같은 키셋 순서)
  async listActive(
    userId: string,
    limit: number,
    after: Cursor | null,
    filter: BookmarkFilter = {},
  ): Promise<BookmarkRecord[]> {
    const rows = await this.prisma.bookmark.findMany({
      where: {
        userId,
        deletedAt: null,
        ...categoryWhere(filter),
        ...(after && keyset("createdAt", after)),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      select: RECORD_SELECT,
    });
    return rows.map(toRecord);
  }

  // FEAT-002 AC-03. 최근 삭제 순
  async listDeleted(
    userId: string,
    limit: number,
    after: Cursor | null,
    filter: BookmarkFilter = {},
  ): Promise<BookmarkRecord[]> {
    const rows = await this.prisma.bookmark.findMany({
      where: {
        userId,
        deletedAt: { not: null },
        ...categoryWhere(filter),
        ...(after && keyset("deletedAt", after)),
      },
      orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      select: RECORD_SELECT,
    });
    return rows.map(toRecord);
  }

  // 소유자 조건을 항상 함께 건다(다른 사용자의 ID는 없는 것과 같다, AC-07)
  async findOwned(userId: string, id: string): Promise<BookmarkRecord | null> {
    return toRecordOrNull(
      await this.prisma.bookmark.findFirst({
        where: { id, userId },
        select: RECORD_SELECT,
      }),
    );
  }

  // 활성일 때만 삭제 표시. 이미 삭제됐으면 0(멱등은 서비스가 판단)
  async softDelete(userId: string, id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.bookmark.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: now },
    });
    return count === 1;
  }

  // FEAT-011 AC-01·02, FEAT-008 AC-09. 활성이고 본인 것일 때만 바꾼다. 주어진 항목만 고친다. 없으면 null
  // tags를 주면 그 목록으로 통째로 바꾼다(빈 배열이면 모두 뗀다). 제목·카테고리와 한 트랜잭션.
  // 활성 행이 아니면(휴지통·남의 것·없음) 아무것도 바꾸지 않고 null. 태그 상한을 넘으면 전부 되돌린다
  async update(
    userId: string,
    id: string,
    data: {
      title?: string | null;
      body?: string;
      categoryId?: string | null;
      favoritedAt?: Date | null;
    },
    tags?: TagName[],
  ): Promise<BookmarkRecord | null> {
    const ok = await this.prisma.$transaction(async (tx) => {
      // 행을 잠가 동시 수정이 태그를 섞지 않게 한다. 바꿀 칸이 없어도 updatedAt을 갱신한다
      const { count } = await tx.bookmark.updateMany({
        where: {
          id,
          userId,
          deletedAt: null,
          ...(data.body !== undefined ? { kind: "memo" } : {}),
        },
        data: { ...data, updatedAt: new Date() },
      });
      if (count !== 1) return false;
      if (tags) {
        await tx.bookmarkTag.deleteMany({ where: { bookmarkId: id } });
        if (tags.length > 0) await attachTags(tx, userId, id, tags);
      }
      return true;
    });
    return ok ? this.findOwned(userId, id) : null;
  }

  // 삭제된 것만 되살린다. 같은 URL의 활성 북마크가 있으면 부분 UNIQUE가 거부한다(P2002, AC-06의 최종 권위)
  async restore(userId: string, id: string): Promise<BookmarkRecord | null> {
    const [restored] = await this.prisma.bookmark.updateManyAndReturn({
      where: { id, userId, deletedAt: { not: null } },
      data: { deletedAt: null },
      select: { id: true },
    });
    return restored ? this.findOwned(userId, restored.id) : null;
  }
}

// FEAT-008 AC-11 목록 필터. 둘 다 없으면 전체. FEAT-015 favorite: 즐겨찾기만(카테고리 필터와 함께 걸 수 있다)
export type BookmarkFilter = {
  categoryId?: string;
  uncategorized?: boolean;
  favorite?: boolean;
};

function categoryWhere(filter: BookmarkFilter): Prisma.BookmarkWhereInput {
  const favorite: Prisma.BookmarkWhereInput = filter.favorite
    ? { favoritedAt: { not: null } }
    : {};
  if (filter.categoryId) return { ...favorite, categoryId: filter.categoryId };
  if (filter.uncategorized) return { ...favorite, categoryId: null };
  return favorite;
}

function keyset(
  field: "createdAt" | "deletedAt",
  after: Cursor,
): Prisma.BookmarkWhereInput {
  return {
    OR: [
      { [field]: { lt: after.at } },
      { [field]: after.at, id: { lt: after.id } },
    ],
  };
}

// 새 이름만 만들고(동시 생성은 UNIQUE가 하나로) 링크에 연결한다. 상한은 트랜잭션 안에서 센다.
// 동시 요청이 겹치면 상한을 몇 개 넘을 수 있다(낮은 빈도·낮은 위험, FEAT-010 영향도)
async function attachTags(
  tx: Tx,
  userId: string,
  bookmarkId: string,
  tags: TagName[],
): Promise<void> {
  const names = tags.map((t) => t.normalizedName);
  const existing = await tx.tag.findMany({
    where: { userId, normalizedName: { in: names } },
    select: { normalizedName: true },
  });
  const missing = tags.length - existing.length;
  if (missing > 0) {
    const total = await tx.tag.count({ where: { userId } });
    if (total + missing > MAX_TAGS_PER_USER) throw new TagLimitExceededError();
    await tx.tag.createMany({
      data: tags.map((t) => ({ userId, ...t })),
      skipDuplicates: true,
    });
  }
  const ids = await tx.tag.findMany({
    where: { userId, normalizedName: { in: names } },
    select: { id: true },
  });
  await tx.bookmarkTag.createMany({
    data: ids.map((t) => ({ bookmarkId, tagId: t.id })),
    skipDuplicates: true,
  });
}
