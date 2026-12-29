import { Injectable } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { createSlug } from "./lib/slug.js";
import {
  PUBLICATION_SELECT,
  type PublicationInput,
  type PublicationRecord,
} from "./publication-record.js";

const SLUG_ATTEMPTS = 3;

// 공유 페이지에는 링크만 보인다. 메모·이미지를 공개할지는 정하지 않았다(FEAT-014 AC-10, D-33)
const PUBLIC_BOOKMARK_WHERE = {
  deletedAt: null,
  kind: "link",
} as const satisfies Prisma.BookmarkWhereInput;

// 공개 응답에 필요한 값만 읽는다(카테고리·태그·소유자는 조회하지 않는다)
const PUBLIC_ITEM_SELECT = {
  note: true,
  bookmark: {
    select: {
      originalUrl: true,
      title: true,
      pageTitle: true,
      resolvedUrl: true,
      thumbnailKey: true,
      thumbnailStatus: true,
      thumbnailSource: true,
      thumbnailSourceUrl: true,
      faviconUrl: true,
    },
  },
} as const satisfies Prisma.BucketItemSelect;

export type PublicItemRecord = Prisma.BucketItemGetPayload<{
  select: typeof PUBLIC_ITEM_SELECT;
}>;

const PUBLIC_BUCKET_SELECT = {
  id: true,
  title: true,
  description: true,
  coverArt: true,
  updatedAt: true,
  // AC-11. 휴지통에 없는 링크만, 버킷의 직접 순서(같은 자리면 넣은 순서 — FEAT-016 AC-12와 같다)
  items: {
    where: { bookmark: PUBLIC_BOOKMARK_WHERE },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { bookmarkId: "asc" }],
    select: PUBLIC_ITEM_SELECT,
  },
} satisfies Prisma.BucketSelect;

export type PublicPageRecord = {
  showNotes: boolean;
  layout: string;
  bucket: Prisma.BucketGetPayload<{ select: typeof PUBLIC_BUCKET_SELECT }>;
};

const LIST_SELECT = {
  ...PUBLICATION_SELECT,
  bucket: {
    select: {
      id: true,
      title: true,
      description: true,
      coverArt: true,
      _count: {
        select: { items: { where: { bookmark: PUBLIC_BOOKMARK_WHERE } } },
      },
    },
  },
} as const satisfies Prisma.PublicationSelect;

export type PublicationListRecord = Prisma.PublicationGetPayload<{
  select: typeof LIST_SELECT;
}>;

@Injectable()
export class PublicationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // AC-01~04. 버킷 행을 잠가 두 탭이 동시에 켜도 행과 주소가 하나다. 남의 버킷이거나, 만든 적 없는데 끄면 null
  async set(
    userId: string,
    bucketId: string,
    input: PublicationInput,
  ): Promise<PublicationRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const owned = await tx.$queryRaw<{ id: string }[]>`
        SELECT b.id FROM buckets b
        JOIN workspaces w ON w.id = b.workspace_id
        WHERE b.id = ${bucketId}::uuid AND w.owner_user_id = ${userId}::uuid
        FOR UPDATE OF b`;
      if (owned.length === 0) return null;

      const existing = await tx.publication.findUnique({
        where: { bucketId },
        select: PUBLICATION_SELECT,
      });
      if (!existing) {
        if (!input.active) return null;
        await insertWithNewSlug(tx, bucketId, input);
        return tx.publication.findUniqueOrThrow({
          where: { bucketId },
          select: PUBLICATION_SELECT,
        });
      }
      return tx.publication.update({
        where: { bucketId },
        data: {
          isActive: input.active,
          showNotes: input.showNotes,
          layout: input.layout,
          // 꺼진 것을 다시 켤 때만 새 시각(AC-03)
          ...(input.active && !existing.isActive
            ? { publishedAt: new Date() }
            : {}),
        },
        select: PUBLICATION_SELECT,
      });
    });
  }

  // AC-16. 공유 중인 것만, 켠 시각 최신순
  listActive(userId: string): Promise<PublicationListRecord[]> {
    return this.prisma.publication.findMany({
      where: { isActive: true, bucket: { workspace: { ownerUserId: userId } } },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      select: LIST_SELECT,
    });
  }

  // AC-08·12. 꺼진 페이지는 없는 페이지와 같다
  findPublic(slug: string): Promise<PublicPageRecord | null> {
    return this.prisma.publication.findFirst({
      where: { slug, isActive: true },
      select: {
        showNotes: true,
        layout: true,
        bucket: { select: PUBLIC_BUCKET_SELECT },
      },
    });
  }
}

// 주소가 겹치면(거의 없다) 새로 뽑는다. 실패한 INSERT가 트랜잭션을 깨지 않도록 ON CONFLICT로 받는다
async function insertWithNewSlug(
  tx: Prisma.TransactionClient,
  bucketId: string,
  { showNotes, layout }: PublicationInput,
): Promise<void> {
  for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
    const inserted = await tx.$executeRaw`
      INSERT INTO publications (bucket_id, slug, is_active, show_notes, layout, published_at)
      VALUES (${bucketId}::uuid, ${createSlug()}, true, ${showNotes}, ${layout}, ${new Date()})
      ON CONFLICT (slug) DO NOTHING`;
    if (inserted === 1) return;
  }
  throw new Error("공유 주소를 만들지 못했다(slug 충돌 반복)");
}
