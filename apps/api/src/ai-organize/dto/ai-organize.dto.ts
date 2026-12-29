import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { BookmarkResponse } from "../../bookmarks/dto/bookmark-response.dto.js";

const SOURCES = ["ai", "history", "none"] as const;
const MAX_ITEMS = 50;

export class AiOrganizeStatusResponse {
  @ApiProperty({ description: "꺼져 있으면 버튼을 그리지 않는다" })
  enabled!: boolean;

  @ApiProperty({ description: "오늘 남은 횟수(한국 시간 자정에 초기화)" })
  remainingToday!: number;
}

export class AiOrganizeItemResponse {
  @ApiProperty({ type: BookmarkResponse })
  bookmark!: BookmarkResponse;

  @ApiProperty({ type: String, format: "uuid", nullable: true })
  categoryId!: string | null;

  @ApiProperty({
    enum: SOURCES,
    description:
      "ai: AI 제안 · history: 같은 사이트를 전에 넣은 곳 · none: 직접 고르기",
  })
  source!: (typeof SOURCES)[number];
}

export class AiOrganizeSuggestionsResponse {
  @ApiProperty({ type: [AiOrganizeItemResponse] })
  items!: AiOrganizeItemResponse[];

  @ApiProperty({ description: "이번에 못 담은 미분류 수" })
  moreCount!: number;

  @ApiProperty()
  remainingToday!: number;
}

export class CategoryChoiceDto {
  @ApiProperty({ format: "uuid" })
  @IsUUID()
  bookmarkId!: string;

  @ApiProperty({ format: "uuid" })
  @IsUUID()
  categoryId!: string;
}

export class CategoryChoicesDto {
  @ApiProperty({
    type: [CategoryChoiceDto],
    minItems: 1,
    maxItems: MAX_ITEMS,
    description: "같은 bookmarkId를 두 번 넣을 수 없다",
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ITEMS)
  @ArrayUnique((item: CategoryChoiceDto) => item?.bookmarkId)
  @ValidateNested({ each: true })
  @Type(() => CategoryChoiceDto)
  items!: CategoryChoiceDto[];
}

export class AppliedChoicesResponse {
  @ApiProperty({
    type: [CategoryChoiceDto],
    description: "실제로 바뀐 것만. 되돌릴 때 그대로 보낸다",
  })
  applied!: CategoryChoiceDto[];
}

export class UndoneChoicesResponse {
  @ApiProperty()
  undoneCount!: number;
}
