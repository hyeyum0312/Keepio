-- FEAT-021·ADR-029. AI 정리를 하루에 몇 번 썼는지(한국 시간 날짜 기준). 제안 내용은 저장하지 않는다
CREATE TABLE "ai_usages" (
    "user_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL,
    CONSTRAINT "ai_usages_pkey" PRIMARY KEY ("user_id", "day"),
    CONSTRAINT "ai_usages_count_check" CHECK ("count" >= 0)
);

-- 서비스 전체 하루 합계와 오래된 행 정리
CREATE INDEX "ai_usages_day_idx" ON "ai_usages"("day");

ALTER TABLE "ai_usages" ADD CONSTRAINT "ai_usages_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 되돌리기(수동)
-- DROP TABLE "ai_usages";
-- DELETE FROM "_prisma_migrations" WHERE migration_name = '20261229020000_add_ai_usages';
