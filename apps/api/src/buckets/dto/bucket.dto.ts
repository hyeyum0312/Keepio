import { applyDecorators } from "@nestjs/common";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateIf,
} from "class-validator";
import { BookmarkResponse } from "../../bookmarks/dto/bookmark-response.dto.js";
import { PublicationResponse } from "../../publications/dto/publication.dto.js";
import {
  BUCKET_COVER_ART_COUNT,
  MAX_BUCKET_DESCRIPTION,
  MAX_BUCKET_NOTE,
  MAX_BUCKET_TITLE,
  MAX_ITEMS_PER_BUCKET,
} from "../lib/bucket-text.js";

export const BUCKET_SORTS = ["updated", "created", "name"] as const;
export type BucketSort = (typeof BUCKET_SORTS)[number];

export const BUCKET_ITEM_SORTS = [
  "manual",
  "added_desc",
  "added_asc",
  "title",
] as const;
export type BucketItemSort = (typeof BUCKET_ITEM_SORTS)[number];

// "a,b,c" 또는 같은 이름 여러 번(?bookmarkIds=a&bookmarkIds=b)
function toIdList({ value }: { value: unknown }): unknown {
  if (typeof value === "string") {
    return value === "" ? [] : value.split(",");
  }
  return value;
}

// FEAT-016 AC-02·10
export class ListBucketsQuery {
  @ApiPropertyOptional({ enum: BUCKET_SORTS, default: "updated" })
  @IsOptional()
  @IsIn(BUCKET_SORTS)
  sort: BucketSort = "updated";

  @ApiPropertyOptional({
    type: String,
    description:
      "쉼표로 구분한 링크 ID(1~100개). 주면 버킷마다 이 중 이미 들어 있는 수(containsCount)를 준다",
    example: "3f2a…,9b1c…",
  })
  @IsOptional()
  @Transform(toIdList)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID("all", { each: true })
  bookmarkIds?: string[];
}

// 길이는 서비스가 공백 정리 뒤에 판단해 도메인 문구로 거부한다(ADR-009)
export class CreateBucketDto {
  @ApiProperty({ maxLength: MAX_BUCKET_TITLE, example: "브랜딩 무드보드" })
  @IsString()
  title!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MAX_BUCKET_DESCRIPTION,
    description: "비우면 없음",
  })
  @IsOptional()
  @ValidateIf((o: CreateBucketDto) => o.description !== null)
  @IsString()
  description?: string | null;
}

// FEAT-016 AC-04. 보낸 항목만 고친다
export class UpdateBucketDto {
  @ApiPropertyOptional({ maxLength: MAX_BUCKET_TITLE })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: MAX_BUCKET_DESCRIPTION,
    description: "비우거나 null이면 설명을 지운다",
  })
  @IsOptional()
  @ValidateIf((o: UpdateBucketDto) => o.description !== null)
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 0,
    maximum: BUCKET_COVER_ART_COUNT - 1,
    description: "중성 아트 번호(0~7). null이면 버킷 ID로 자동",
  })
  @IsOptional()
  @ValidateIf((o: UpdateBucketDto) => o.coverArt !== null)
  @IsInt()
  @Min(0)
  @Max(BUCKET_COVER_ART_COUNT - 1)
  coverArt?: number | null;
}

export class BucketResponse {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ maxLength: MAX_BUCKET_TITLE })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "중성 아트 번호(0~7). null이면 화면이 버킷 ID로 고른다",
  })
  coverArt!: number | null;

  @ApiProperty({ description: "휴지통에 없는 링크 수" })
  itemCount!: number;

  @ApiProperty({ format: "date-time" })
  createdAt!: string;

  @ApiProperty({
    format: "date-time",
    description: "이름·설명·표지, 넣기·빼기·순서·버킷 메모 때 바뀐다",
  })
  updatedAt!: string;

  @ApiProperty({
    type: PublicationResponse,
    nullable: true,
    description:
      "공유 페이지(FEAT-018). 만든 적이 없으면 null, 껐으면 active=false",
  })
  publication!: PublicationResponse | null;

  @ApiPropertyOptional({
    description: "버킷 하나를 조회했을 때만: 메모가 있는 링크 수(휴지통 제외)",
  })
  noteCount?: number;

  @ApiPropertyOptional({
    description:
      "목록을 bookmarkIds와 함께 요청했을 때만: 그 링크 중 이 버킷에 이미 들어 있는 수",
  })
  containsCount?: number;
}

export class BucketListResponse {
  @ApiProperty({ type: [BucketResponse] })
  items!: BucketResponse[];
}

// FEAT-016 AC-12
export class ListBucketItemsQuery {
  @ApiPropertyOptional({
    enum: BUCKET_ITEM_SORTS,
    default: "manual",
    description:
      "manual: 버킷 안 직접 순서 · added_desc/added_asc: 넣은 시각 · title: 제목",
  })
  @IsOptional()
  @IsIn(BUCKET_ITEM_SORTS)
  sort: BucketItemSort = "manual";

  @ApiPropertyOptional({
    description: "제목·주소·태그·버킷 메모에서 찾는다(대소문자 무시)",
  })
  @IsOptional()
  @IsString()
  q?: string;
}

// 링크 넣기·빼기·순서에 쓰는 ID 목록(중복 없는 UUID 1~max개)
function IdList(max: number) {
  return applyDecorators(
    ApiProperty({
      type: [String],
      minItems: 1,
      maxItems: max,
      uniqueItems: true,
    }),
    IsArray(),
    ArrayMinSize(1),
    ArrayMaxSize(max),
    ArrayUnique(),
    IsUUID("all", { each: true }),
  );
}

// FEAT-016 AC-07. 여러 버킷에 한 번에 넣는다(맨 뒤, 이미 있으면 건너뜀)
export class AddBucketItemsDto {
  @IdList(20)
  bucketIds!: string[];

  @IdList(100)
  bookmarkIds!: string[];
}

export class AddBucketItemsResult {
  @ApiProperty({ format: "uuid" })
  bucketId!: string;

  @ApiProperty({ description: "새로 넣은 링크 수" })
  addedCount!: number;

  @ApiProperty({ description: "이미 들어 있어 건너뛴 링크 수" })
  skippedCount!: number;
}

export class AddBucketItemsResponse {
  @ApiProperty({ type: [AddBucketItemsResult] })
  results!: AddBucketItemsResult[];
}

// FEAT-016 AC-09
export class RemoveBucketItemsDto {
  @IdList(100)
  bookmarkIds!: string[];
}

export class RemoveBucketItemsResponse {
  @ApiProperty()
  removedCount!: number;
}

// FEAT-016 AC-14. 휴지통이 아닌 링크 전부를 새 순서로
export class ReorderBucketDto {
  @IdList(MAX_ITEMS_PER_BUCKET)
  bookmarkIds!: string[];
}

// FEAT-016 AC-15
export class UpdateBucketItemDto {
  @ApiProperty({
    type: String,
    nullable: true,
    maxLength: MAX_BUCKET_NOTE,
    description: "버킷 메모. 비우거나 null이면 지운다",
  })
  @ValidateIf((o: UpdateBucketItemDto) => o.note !== null)
  @IsString()
  note!: string | null;
}

export class BucketItemNoteResponse {
  @ApiProperty({ format: "uuid" })
  bookmarkId!: string;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;
}

export class BucketItemResponse {
  @ApiProperty({ type: BookmarkResponse })
  bookmark!: BookmarkResponse;

  @ApiProperty({ description: "버킷 안 직접 순서(0부터)" })
  position!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "이 버킷에서만 보이는 메모",
  })
  note!: string | null;

  @ApiProperty({ format: "date-time", description: "버킷에 넣은 시각" })
  addedAt!: string;
}

export class BucketItemListResponse {
  @ApiProperty({ type: [BucketItemResponse] })
  items!: BucketItemResponse[];
}
