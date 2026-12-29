-- FEAT-014, ADR-020. 항목 종류(링크·메모·이미지). 기존 행은 모두 link
CREATE TYPE "bookmark_kind" AS ENUM ('link', 'memo', 'image');

ALTER TABLE "bookmarks"
  ADD COLUMN "kind" "bookmark_kind" NOT NULL DEFAULT 'link',
  ADD COLUMN "body" TEXT,
  ALTER COLUMN "original_url" DROP NOT NULL,
  ALTER COLUMN "normalized_url" DROP NOT NULL;

-- 주소는 링크에만, 본문은 메모에만 있다(Prisma 스키마로 표현되지 않아 SQL로 둔다)
ALTER TABLE "bookmarks"
  ADD CONSTRAINT "bookmarks_kind_url_check"
    CHECK (("kind" = 'link') = ("normalized_url" IS NOT NULL) AND ("kind" = 'link') = ("original_url" IS NOT NULL)),
  ADD CONSTRAINT "bookmarks_kind_body_check"
    CHECK (("kind" = 'memo') = ("body" IS NOT NULL)),
  ADD CONSTRAINT "bookmarks_body_length_check"
    CHECK (char_length("body") BETWEEN 1 AND 20000);
