import { describe, expect, it } from "vitest";
import { cleanSuggestions } from "./clean-suggestions.js";
import { kstDay } from "./kst-day.js";
import { isMixedHost, siteHost } from "./site-host.js";

describe("AI 정리 규칙 (FEAT-021)", () => {
  it("AC-07: 모르는 번호·소수·중복은 버린다", () => {
    const picked = cleanSuggestions(
      [
        { link: 0, category: 1 },
        { link: 0, category: 0 },
        { link: 1, category: 2 },
        { link: 9, category: 0 },
        { link: -1, category: 0 },
        { link: 2, category: 0.5 },
        { link: 2, category: -1 },
      ],
      3,
      2,
    );
    expect([...picked]).toEqual([[0, 1]]);
  });

  it("AC-10: 날짜는 한국 시간 자정에 바뀐다", () => {
    expect(kstDay(new Date("2026-12-29T14:59:59Z"))).toBe("2026-12-29");
    expect(kstDay(new Date("2026-12-29T15:00:00Z"))).toBe("2026-12-30");
  });

  it("AC-05: www.·m.을 뺀 호스트로 묶고, 주제가 섞인 사이트는 뺀다", () => {
    expect(siteHost("https://m.coupang.com/vp/products/1?x=1")).toBe(
      "coupang.com",
    );
    expect(siteHost(null)).toBe("");
    expect(isMixedHost(siteHost("https://www.youtube.com/watch?v=1"))).toBe(
      true,
    );
    expect(isMixedHost("coupang.com")).toBe(false);
  });
});
