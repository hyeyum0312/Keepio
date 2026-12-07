import { describe, expect, it } from "vitest";
import { toBucketTitle, toOptionalText } from "./bucket-text.js";

describe("toBucketTitle", () => {
  it("AC-03: 앞뒤 공백을 지운다", () => {
    expect(toBucketTitle("  브랜딩 무드보드 ")).toBe("브랜딩 무드보드");
  });

  it("AC-03: 비었거나 공백뿐이면 거부한다", () => {
    expect(toBucketTitle("")).toBeNull();
    expect(toBucketTitle("   ")).toBeNull();
  });

  it("AC-03: 40자까지 허용하고 41자는 거부한다(이모지는 한 글자)", () => {
    expect(toBucketTitle("가".repeat(40))).toBe("가".repeat(40));
    expect(toBucketTitle("가".repeat(41))).toBeNull();
    expect(toBucketTitle("😀".repeat(40))).toBe("😀".repeat(40));
  });
});

describe("toOptionalText", () => {
  it("AC-03·15: 비었거나 공백뿐이면 null", () => {
    expect(toOptionalText("", 200)).toBeNull();
    expect(toOptionalText("  \n ", 200)).toBeNull();
    expect(toOptionalText(null, 200)).toBeNull();
  });

  it("AC-15: 앞뒤 공백만 지우고 줄바꿈은 그대로 둔다", () => {
    expect(toOptionalText(" 첫 줄\n둘째 줄 ", 500)).toBe("첫 줄\n둘째 줄");
  });

  it("AC-15: 최대 길이를 넘으면 undefined(거부)", () => {
    expect(toOptionalText("a".repeat(500), 500)).toBe("a".repeat(500));
    expect(toOptionalText("a".repeat(501), 500)).toBeUndefined();
  });
});
