import { describe, expect, it } from "vitest";
import { entrySubtitle, textKind } from "./entry-kind";

describe("종류 판단 (FEAT-014 AC-01)", () => {
  // 같은 표가 apps/api/src/bookmarks/lib/memo.test.ts에도 있다. 한쪽만 바꾸지 않는다
  it.each([
    ["https://example.com/a?b=1", "link"],
    ["  HTTP://example.com  ", "link"],
    ["https://example.com 읽어 보기", "memo"],
    ["https://a.com\nhttps://b.com", "memo"],
    ["example.com", "memo"],
    ["ftp://example.com", "memo"],
    ["https://", "memo"],
    ["   ", null],
  ])("%j → %s", (text, kind) => {
    expect(textKind(text)).toBe(kind);
  });

  it("AC-07: 제목 아래 줄은 종류마다 다르다", () => {
    expect(
      entrySubtitle({ kind: "link", url: "https://a.com/x", bodyLength: null }),
    ).toBe("a.com");
    expect(entrySubtitle({ kind: "memo", url: null, bodyLength: 1200 })).toBe(
      "메모 · 1,200자",
    );
    expect(entrySubtitle({ kind: "image", url: null, bodyLength: null })).toBe(
      "이미지 · 직접 올림",
    );
  });
});
