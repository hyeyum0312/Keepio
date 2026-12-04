import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString } from "class-validator";

// FEAT-008 AC-15·17. 보낸 항목만 고친다.
// name: 이름 바꾸기(2026-12-04). 길이(1~20자)·같은 이름은 서비스가 공백 정리 뒤에 판단해 도메인 문구로 거부한다(ADR-009)
export class UpdateCategoryDto {
  @ApiPropertyOptional({
    maxLength: 20,
    example: "여행",
    description:
      "새 이름. 공백·대소문자만 다른 다른 카테고리가 있으면 409와 그 ID(합치기를 권할 때 쓴다)",
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    type: Boolean,
    description:
      "고정 여부. 고정한 카테고리는 목록 맨 위에 온다(사용자당 8개까지). 같은 값을 다시 보내도 성공한다",
  })
  @IsOptional()
  @IsBoolean()
  pinned?: boolean;
}
