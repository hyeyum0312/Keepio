import { ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from "class-validator";

// FEAT-011 AC-01·02(제목)와 FEAT-008 AC-09(카테고리 이동), LINK-03 모달(태그 바꾸기). 보낸 항목만 고친다.
// 제목은 null·빈 문자열·공백뿐이면 사용자 제목을 지운다(표시 제목은 페이지 제목 → 사이트 이름).
// 길이(500자)는 서비스가 공백 정리 뒤에 판단해 도메인 문구로 거부한다(ADR-009)
export class UpdateBookmarkDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    example: "다이어리 데이 체크 다이어리",
    description: "비우거나 null이면 사용자 제목을 지운다. 보내지 않으면 그대로",
  })
  @IsOptional()
  @ValidateIf((o: UpdateBookmarkDto) => o.title !== null)
  @IsString()
  title?: string | null;

  // FEAT-014 AC-08. 메모 본문. 링크·이미지에 보내면 KIND_MISMATCH
  @ApiPropertyOptional({
    maxLength: 20_000,
    description: "메모 본문(메모만). 보내지 않으면 그대로",
  })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiPropertyOptional({
    type: String,
    format: "uuid",
    nullable: true,
    description:
      "링크의 카테고리(FEAT-008). null이면 미분류. 보내지 않으면 그대로",
  })
  @IsOptional()
  @ValidateIf((o: UpdateBookmarkDto) => o.categoryId !== null)
  @IsUUID()
  categoryId?: string | null;

  // LINK-03(2026-12-01): 태그 목록 전체를 이 값으로 바꾼다. 빈 배열이면 모두 뗀다. 규칙은 저장 때와 같다(FEAT-010 AC-01·02)
  @ApiPropertyOptional({
    type: [String],
    example: ["모션", "랜딩"],
    description:
      "태그 전체를 이 목록으로 바꾼다. 빈 배열이면 모두 뗀다. 보내지 않으면 그대로",
  })
  @IsOptional()
  @IsArray()
  // 요청 크기 상한(사용자 문구 대상이 아닌 비정상 입력)
  @ArrayMaxSize(50)
  @IsString({ each: true })
  tags?: string[];

  // FEAT-015 AC-01. 목록 줄·카드의 ★ 버튼
  @ApiPropertyOptional({
    type: Boolean,
    description: "즐겨찾기 켜기(true)·끄기(false). 보내지 않으면 그대로",
  })
  @IsOptional()
  @IsBoolean()
  favorite?: boolean;
}
