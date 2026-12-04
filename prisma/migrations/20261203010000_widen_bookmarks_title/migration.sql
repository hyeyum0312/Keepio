-- 사용자 제목 최대 길이 100 → 500자(2026-12-03 사용자 요청). 넓히기만 하므로 기존 값은 그대로다
ALTER TABLE "bookmarks" ALTER COLUMN "title" SET DATA TYPE VARCHAR(500);
