-- FEAT-016·ADR-023 버킷. 워크스페이스(버킷의 주인) → 버킷 → 버킷–링크 연결(순서·버킷 메모)
CREATE TYPE "workspace_kind" AS ENUM ('personal');

CREATE TABLE "workspaces" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_user_id" UUID NOT NULL,
    "kind" "workspace_kind" NOT NULL DEFAULT 'personal',
    "name" VARCHAR(60) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id")
);

-- 사용자당 개인 워크스페이스 하나(동시 생성의 최종 권위)
CREATE UNIQUE INDEX "workspaces_personal_owner_key" ON "workspaces"("owner_user_id") WHERE kind = 'personal';

ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_owner_user_id_fkey"
    FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 기존 사용자 백필(AC-01). 새 사용자는 가입 트랜잭션에서 만든다
INSERT INTO "workspaces" ("owner_user_id", "kind", "name")
SELECT "id", 'personal', '내 워크스페이스' FROM "users";

CREATE TABLE "buckets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "workspace_id" UUID NOT NULL,
    "title" VARCHAR(40) NOT NULL,
    "description" VARCHAR(200),
    "cover_art" SMALLINT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "buckets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "buckets_cover_art_check" CHECK ("cover_art" BETWEEN 0 AND 7)
);

CREATE INDEX "buckets_workspace_id_updated_at_idx" ON "buckets"("workspace_id", "updated_at" DESC);

ALTER TABLE "buckets" ADD CONSTRAINT "buckets_workspace_id_fkey"
    FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 링크는 복사하지 않고 가리킨다(ADR-018). 휴지통 링크의 연결은 남기고(복구하면 자리·메모 그대로), 영구 삭제되면 함께 지운다
CREATE TABLE "bucket_items" (
    "bucket_id" UUID NOT NULL,
    "bookmark_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bucket_items_pkey" PRIMARY KEY ("bucket_id", "bookmark_id")
);

CREATE INDEX "bucket_items_bucket_id_position_idx" ON "bucket_items"("bucket_id", "position");
CREATE INDEX "bucket_items_bookmark_id_idx" ON "bucket_items"("bookmark_id");

ALTER TABLE "bucket_items" ADD CONSTRAINT "bucket_items_bucket_id_fkey"
    FOREIGN KEY ("bucket_id") REFERENCES "buckets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bucket_items" ADD CONSTRAINT "bucket_items_bookmark_id_fkey"
    FOREIGN KEY ("bookmark_id") REFERENCES "bookmarks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
