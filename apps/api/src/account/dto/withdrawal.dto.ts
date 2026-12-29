import { ApiProperty } from "@nestjs/swagger";

// FEAT-019 AC-07
export class WithdrawalSummaryResponse {
  @ApiProperty({ description: "지워질 링크 수(휴지통 포함)" })
  bookmarkCount!: number;

  @ApiProperty({ description: "닫힐 공유 페이지 수(공유 중인 것만)" })
  publicationCount!: number;
}
