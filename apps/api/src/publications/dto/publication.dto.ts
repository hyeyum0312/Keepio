import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean } from "class-validator";

// FEAT-018 AC-01·02·04
export class SetPublicationDto {
  @ApiProperty({ description: "true면 공유를 켜고 false면 끈다" })
  @IsBoolean()
  active!: boolean;

  @ApiProperty({ description: "버킷 메모도 공유 페이지에 보일지" })
  @IsBoolean()
  showNotes!: boolean;
}

export class PublicationResponse {
  @ApiProperty({
    description: "공유 주소 /p/{slug}. 껐다 켜도 같다",
    example: "7hQ2mXc9Tk",
  })
  slug!: string;

  @ApiProperty({ description: "지금 공유 중인지" })
  active!: boolean;

  @ApiProperty({ description: "버킷 메모도 보이는지" })
  showNotes!: boolean;

  @ApiProperty({
    format: "date-time",
    description: "마지막으로 공유를 켠 시각",
  })
  publishedAt!: string;
}

// FEAT-018 AC-16
export class PublicationListItemResponse {
  @ApiProperty({ format: "uuid", description: "버킷 ID" })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "중성 아트 번호(0~7). null이면 화면이 버킷 ID로 고른다",
  })
  coverArt!: number | null;

  @ApiProperty({ description: "휴지통에 없는 링크 수" })
  itemCount!: number;

  @ApiProperty({ type: PublicationResponse })
  publication!: PublicationResponse;
}

export class PublicationListResponse {
  @ApiProperty({ type: [PublicationListItemResponse] })
  items!: PublicationListItemResponse[];
}

export class PublicThumbnailResponse {
  @ApiProperty({
    type: String,
    nullable: true,
    description: "보관한 썸네일의 서명 주소(짧게 만료)",
  })
  url!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "링크 페이지의 원본 이미지 주소",
  })
  sourceUrl!: string | null;
}

// FEAT-018 AC-08·09. 공개해도 되는 값만. 항목을 더하기 전에 ADR-025 5번을 확인한다
export class PublicPageItemResponse {
  @ApiProperty()
  url!: string;

  @ApiProperty({ description: "표시 제목" })
  title!: string;

  @ApiProperty({ example: "press.stripe.com" })
  siteHost!: string;

  @ApiProperty({
    type: PublicThumbnailResponse,
    nullable: true,
    description: "없거나 직접 올린 썸네일이면 null",
  })
  thumbnail!: PublicThumbnailResponse | null;

  @ApiProperty({ type: String, nullable: true })
  faviconUrl!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "버킷 메모. 메모 공개를 끄면 늘 null",
  })
  note!: string | null;
}

export class PublicPageResponse {
  @ApiProperty()
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ minimum: 0, maximum: 7, description: "표지 그림 번호" })
  coverArt!: number;

  @ApiProperty()
  itemCount!: number;

  @ApiProperty({ format: "date-time" })
  updatedAt!: string;

  @ApiProperty({
    type: [PublicPageItemResponse],
    description: "버킷의 직접 순서",
  })
  items!: PublicPageItemResponse[];
}
