-- FEAT-015 즐겨찾기. ★을 켠 시각(NULL = 아님)과 활성 즐겨찾기 목록용 부분 인덱스
ALTER TABLE "bookmarks" ADD COLUMN "favorited_at" TIMESTAMPTZ(3);

CREATE INDEX "bookmarks_active_favorite_idx" ON "bookmarks"("user_id", "created_at" DESC, "id" DESC) WHERE deleted_at IS NULL AND favorited_at IS NOT NULL;
