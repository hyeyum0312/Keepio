import { BUCKET_COVER_ART_COUNT } from "../../buckets/lib/bucket-text.js";

// 표지를 고르지 않은 버킷의 그림 번호(0~7). 공개 응답에는 버킷 ID를 주지 않아 서버가 정한다.
// 내 화면과 같은 그림이어야 하므로 apps/web/src/shared/lib/pick-by-seed.ts와 같은 계산이다(값은 양쪽 테스트가 고정)
export function autoCoverArt(bucketId: string): number {
  let hash = 0;
  for (let i = 0; i < bucketId.length; i++) {
    hash = (hash * 31 + bucketId.charCodeAt(i)) >>> 0;
  }
  return hash % BUCKET_COVER_ART_COUNT;
}
