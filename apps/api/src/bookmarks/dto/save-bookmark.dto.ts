import { ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from "class-validator";

// 형식·길이는 도메인 오류(INVALID_URL 등)로 거부한다. 여기서 막으면 사용자 문구가 공통 문구가 된다(ADR-009)
export const BOOKMARK_KINDS = ["link", "memo", "image"] as const;
export type BookmarkKind = (typeof BOOKMARK_KINDS)[number];

export class SaveBookmarkDto {
  // FEAT-014. 저장할 때 정해지고 바뀌지 않는다
  @ApiPropertyOptional({
    enum: BOOKMARK_KINDS,
    default: "link",
    description:
      "link: url 필수 · memo: body 필수 · image: 만든 뒤 썸네일 업로드로 이미지를 올린다",
  })
  @IsOptional()
  @IsIn(BOOKMARK_KINDS)
  kind?: BookmarkKind;

  @ApiPropertyOptional({
    example: "https://example.com/article?id=1",
    description: "kind가 link일 때 필수",
  })
  @ValidateIf(
    (o: SaveBookmarkDto) =>
      (o.kind ?? "link") === "link" || o.url !== undefined,
  )
  @IsString()
  url?: string;

  // FEAT-014 AC-03. 앞뒤 공백 제거 후 1~20,000자
  @ApiPropertyOptional({
    maxLength: 20_000,
    description: "메모 본문. kind가 memo일 때만",
  })
  @IsOptional()
  @IsString()
  body?: string;

  // FEAT-010 AC-01. 1~500자(공백 정리 후, 2026-12-03 100→500). 비우면 없음
  @ApiPropertyOptional({ example: "랜딩 모션 레퍼런스", maxLength: 500 })
  @IsOptional()
  @IsString()
  title?: string;

  // FEAT-010 AC-01·02. 각 1~30자, 같은 이름은 하나로, 최대 10개. 개수 오류는 BOOKMARK_TAG_LIMIT
  @ApiPropertyOptional({ type: [String], example: ["모션", "랜딩"] })
  @IsOptional()
  @IsArray()
  // 요청 크기 상한(사용자 문구 대상이 아닌 비정상 입력)
  @ArrayMaxSize(50)
  @IsString({ each: true })
  tags?: string[];

  // FEAT-008 AC-18(2026-12-01): 저장하면서 카테고리도 정한다(선택). 없으면 미분류. 남의·없는 카테고리는 404
  @ApiPropertyOptional({
    type: String,
    format: "uuid",
    description: "저장하면서 넣을 카테고리. 보내지 않으면 미분류",
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}
