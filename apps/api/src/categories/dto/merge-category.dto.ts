import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

// FEAT-008 AC-05 합치기(2026-12-04). 이 카테고리의 링크를 모두 targetId로 옮기고 이 카테고리는 지운다.
// 형식이 틀리거나 남의·없는 ID면 404, 자기 자신이면 400(서비스가 판단)
export class MergeCategoryDto {
  @ApiProperty({ description: "합칠 대상 카테고리 ID", format: "uuid" })
  @IsString()
  targetId!: string;
}
