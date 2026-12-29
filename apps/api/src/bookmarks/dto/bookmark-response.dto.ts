import { ApiProperty } from "@nestjs/swagger";
import { ApiErrorResponse } from "../../common/api-error.js";
import { BOOKMARK_KINDS, type BookmarkKind } from "./save-bookmark.dto.js";

// FEAT-008 AC-16. 목록 줄에 카테고리 이름을 보여 주려고 이름까지 함께 준다
export class BookmarkCategoryResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ maxLength: 20, example: "디자인" })
  name!: string;
}

export class BookmarkTagResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty()
  name!: string;
}

// FEAT-016 AC-11. 이 링크가 들어 있는 버킷(내 링크 분류 줄의 버킷 알약)
export class BookmarkBucketResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ maxLength: 40, example: "브랜딩 무드보드" })
  title!: string;
}

const THUMBNAIL_STATUSES = ["pending", "ready", "failed"] as const;

export class BookmarkThumbnailResponse {
  @ApiProperty({
    enum: THUMBNAIL_STATUSES,
    description:
      "pending: 가져오는 중, ready: 있음, failed: 없음(직접 올리기 가능)",
  })
  status!: (typeof THUMBNAIL_STATUSES)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "API 기준 경로(서명, 10~20분 유효). API 주소를 앞에 붙여 <img>에 쓴다",
  })
  url!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "링크 페이지의 og:image 원본 주소(자동 수집, 직접 올렸으면 null). url을 못 쓰면(만료·파일 없음) 이 주소로 바로 불러온다",
  })
  sourceUrl!: string | null;
}

export class BookmarkResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  // FEAT-014
  @ApiProperty({ enum: BOOKMARK_KINDS, description: "항목 종류" })
  kind!: BookmarkKind;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "사용자가 저장한 원래 URL. 링크가 아니면 null",
  })
  url!: string | null;

  @ApiProperty({ type: String, nullable: true })
  normalizedUrl!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "메모 본문 앞 300자. 메모가 아니면 null. 전체는 GET /api/bookmarks/{id}",
  })
  bodyPreview!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "메모 본문 글자 수. 메모가 아니면 null",
  })
  bodyLength!: number | null;

  @ApiProperty({ format: "date-time" })
  createdAt!: string;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  deletedAt!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "저장할 때 넣은 제목",
  })
  title!: string | null;

  @ApiProperty({
    description:
      "보여 줄 제목: 넣은 제목 → 페이지 제목(og:title) → 도메인. 메모는 넣은 제목 → 본문 첫 줄",
  })
  displayTitle!: string;

  // FEAT-015. 즐겨찾기(★) 여부
  @ApiProperty({ description: "즐겨찾기(★)했는지" })
  favorite!: boolean;

  @ApiProperty({
    enum: ["user", "page", "site", "body"],
    description:
      "displayTitle의 출처: user(넣은 제목) · page(페이지 제목) · site(사이트 이름 — 제목을 못 받음) · body(메모 본문 첫 줄)",
  })
  titleSource!: "user" | "page" | "site" | "body";

  @ApiProperty({
    type: String,
    format: "uuid",
    nullable: true,
    description: "링크의 카테고리 ID(FEAT-008). null이면 미분류",
  })
  categoryId!: string | null;

  @ApiProperty({
    type: BookmarkCategoryResponse,
    nullable: true,
    description:
      "링크의 카테고리(이름까지, AC-16). null이면 미분류. 목록 줄에 이름을 바로 보여 준다",
  })
  category!: BookmarkCategoryResponse | null;

  @ApiProperty({ type: [BookmarkTagResponse], description: "이름순" })
  tags!: BookmarkTagResponse[];

  @ApiProperty({
    type: [BookmarkBucketResponse],
    description: "이 링크가 들어 있는 버킷(이름순, FEAT-016)",
  })
  buckets!: BookmarkBucketResponse[];

  @ApiProperty({ type: BookmarkThumbnailResponse })
  thumbnail!: BookmarkThumbnailResponse;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "링크 페이지가 알려 준 사이트 아이콘 주소(apple-touch-icon → icon). 없으면 null이고 화면은 사이트 주소/favicon.ico를 불러 본다. 보여 줄 썸네일이 없을 때 아트워크 위에 올린다",
  })
  faviconUrl!: string | null;
}

// FEAT-014 AC-08. 수정 모달이 메모 본문 전체를 받는다(목록에는 싣지 않는다)
export class BookmarkDetailResponse extends BookmarkResponse {
  @ApiProperty({
    type: String,
    nullable: true,
    description: "메모 본문 전체. 메모가 아니면 null",
  })
  body!: string | null;
}

export class BookmarkListResponse {
  @ApiProperty({ type: [BookmarkResponse] })
  items!: BookmarkResponse[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: "다음 페이지 요청에 그대로 넘긴다. 없으면 null",
  })
  nextCursor!: string | null;
}

// 409 BOOKMARK_DELETED(저장 시 삭제된 링크, D-01)·BOOKMARK_ALREADY_SAVED(복구 시 같은 링크가 활성, FEAT-002): 관련 북마크 ID
export class BookmarkConflictErrorResponse extends ApiErrorResponse {
  @ApiProperty({ format: "uuid" })
  bookmarkId!: string;
}
