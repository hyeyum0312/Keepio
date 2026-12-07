import { instagramDisplayTitle } from "./instagram-title.js";

describe("인스타그램 자동 제목 표시", () => {
  it("Instagram의 문구만 제거하고 나머지 제목을 유지한다", () => {
    expect(
      instagramDisplayTitle(
        "새 게시물 · Instagram의 사진",
        "https://www.instagram.com/p/abc/",
      ),
    ).toBe("새 게시물 · 사진");
    expect(
      instagramDisplayTitle(
        "Instagram의 오늘 기록",
        "https://instagram.com/reel/abc/",
      ),
    ).toBe("오늘 기록");
  });

  it("다른 사이트의 제목과 인스타그램의 다른 문구는 바꾸지 않는다", () => {
    expect(
      instagramDisplayTitle("Instagram의 사진", "https://example.com/"),
    ).toBe("Instagram의 사진");
    expect(
      instagramDisplayTitle(
        "Studio on Instagram: motion",
        "https://instagram.com/p/abc/",
      ),
    ).toBe("Studio on Instagram: motion");
  });
});
