import { DEFAULT_BUCKET_ART, BUCKET_ART, bucketCover } from "./bucket-art";

// FEAT-018 AC-08. 같은 값이 apps/api/src/publications/lib/publications-lib.test.ts에도 있다.
// 한쪽만 바꾸면 내 화면과 공유 페이지의 표지가 달라진다
describe("표지를 고르지 않은 버킷", () => {
  it.each([
    ["3f2a8c1e-0b7d-4e55-9a61-2d4c8f0e7b13", 1],
    ["a1b2c3d4-e5f6-4789-8abc-def012345678", 1],
  ])("%s는 %i번 그림이다(서버와 같은 값)", (id, art) => {
    expect(bucketCover({ id, coverArt: null })).toBe(
      BUCKET_ART[DEFAULT_BUCKET_ART[art]],
    );
  });
});
