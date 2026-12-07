import { ApiProperty } from "@nestjs/swagger";

// FEAT-002 AC-14. 영구 삭제한 휴지통 링크 수(비어 있으면 0)
export class EmptyTrashResponse {
  @ApiProperty()
  deletedCount!: number;
}
