import { describe, expect, it } from "vitest";
import { isSingleUrl, memoPreview, memoTitle, normalizeMemo } from "./memo.js";

describe("종류 판단 (FEAT-014 AC-01)", () => {
  // 같은 표가 apps/web/src/features/bookmarks/lib/entry-kind.test.ts에도 있다. 한쪽만 바꾸지 않는다
  it.each([
    ["https://example.com/a?b=1", true],
    ["  HTTP://example.com  ", true],
    ["https://example.com 읽어 보기", false],
    ["https://a.com\nhttps://b.com", false],
    ["example.com", false],
    ["ftp://example.com", false],
    ["https://", false],
    ["   ", false],
  ])("%j → 링크 %s", (text, expected) => {
    expect(isSingleUrl(text)).toBe(expected);
  });
});

describe("메모 제목·미리보기 (FEAT-014 AC-03)", () => {
  it.each([
    ["## 오늘 할 일\n본문", "오늘 할 일"],
    ["\n\n- > 인용한 줄\n다음", "인용한 줄"],
    ["---\n진짜 제목", "진짜 제목"],
    ["#해시태그 메모", "#해시태그 메모"],
    ["***", "***"],
  ])("%j → %j", (body, title) => {
    expect(memoTitle(body)).toBe(title);
  });

  it("제목은 100자, 미리보기는 300자에서 자르고 이모지를 반으로 자르지 않는다", () => {
    expect(memoTitle("가".repeat(150))).toHaveLength(100);
    expect(memoPreview("가".repeat(400))).toHaveLength(300);
    expect(memoTitle(`${"가".repeat(99)}😀`)).toBe("가".repeat(99));
  });

  it("앞뒤 공백과 NUL 문자만 없앤다", () => {
    expect(normalizeMemo("  첫 줄\n\n  둘째 줄\u0000 \n")).toBe(
      "첫 줄\n\n  둘째 줄",
    );
  });
});
