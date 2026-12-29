-- FEAT-020 공유 페이지의 링크 보기 방식. 이미 있는 공유 페이지는 카드형 그대로다
ALTER TABLE "publications"
    ADD COLUMN "layout" VARCHAR(10) NOT NULL DEFAULT 'card',
    ADD CONSTRAINT "publications_layout_check" CHECK ("layout" IN ('card', 'list'));
