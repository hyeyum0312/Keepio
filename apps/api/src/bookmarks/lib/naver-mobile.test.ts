import { naverMobileUrl } from "./naver-mobile.js";

describe("naverMobileUrl (FEAT-010 AC-20)", () => {
  it("네이버 주소는 같은 경로의 m. 주소로 바꾼다", () => {
    expect(naverMobileUrl("https://blog.naver.com/user/223456")).toBe(
      "https://m.blog.naver.com/user/223456",
    );
    expect(
      naverMobileUrl("https://smartstore.naver.com/shop/products/1?a=1"),
    ).toBe("https://m.smartstore.naver.com/shop/products/1?a=1");
    expect(naverMobileUrl("https://www.naver.com/")).toBe(
      "https://m.naver.com/",
    );
    expect(naverMobileUrl("https://Cafe.Naver.com/club/1")).toBe(
      "https://m.cafe.naver.com/club/1",
    );
  });

  it("이미 모바일이거나 네이버가 아니면 null(짧은 주소 naver.me 포함)", () => {
    expect(naverMobileUrl("https://m.blog.naver.com/user/1")).toBeNull();
    expect(naverMobileUrl("https://naver.me/abc")).toBeNull();
    expect(naverMobileUrl("https://notnaver.com/x")).toBeNull();
    expect(naverMobileUrl("https://naver.com.evil.example/x")).toBeNull();
    expect(naverMobileUrl("ftp://blog.naver.com/x")).toBeNull();
    expect(naverMobileUrl("not a url")).toBeNull();
  });
});
