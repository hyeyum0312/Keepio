-- FEAT-018·ADR-025 버킷 공유 페이지. 버킷당 하나, 내용은 복사하지 않고 주소와 공유 상태만 갖는다
CREATE TABLE "publications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bucket_id" UUID NOT NULL,
    "slug" VARCHAR(10) NOT NULL,
    "is_active" BOOLEAN NOT NULL,
    "show_notes" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "publications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "publications_slug_check" CHECK ("slug" ~ '^[A-Za-z0-9]{10}$')
);

-- 버킷당 공유 페이지 하나, 주소는 전체에서 하나(동시 요청의 최종 권위)
CREATE UNIQUE INDEX "publications_bucket_id_key" ON "publications"("bucket_id");
CREATE UNIQUE INDEX "publications_slug_key" ON "publications"("slug");

ALTER TABLE "publications" ADD CONSTRAINT "publications_bucket_id_fkey"
    FOREIGN KEY ("bucket_id") REFERENCES "buckets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
