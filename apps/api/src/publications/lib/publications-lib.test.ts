import { describe, expect, it } from "vitest";
import type { PublicItemRecord } from "../publications.repository.js";
import { autoCoverArt } from "./auto-cover.js";
import { toPublicLink } from "./public-link.js";
import { createSlug, isSlug } from "./slug.js";

const thumbnails = {
  publicPath: (key: string | null) => (key ? `/signed/${key}` : null),
};

function record(
  bookmark: Partial<PublicItemRecord["bookmark"]> = {},
  note: string | null = null,
): PublicItemRecord {
  return {
    note,
    bookmark: {
      originalUrl: "https://www.example.com/a",
      title: "제목",
      pageTitle: null,
      resolvedUrl: null,
      thumbnailKey: "k.png",
      thumbnailStatus: "ready",
      thumbnailSource: "auto",
      thumbnailSourceUrl: "https://cdn.example.com/og.png",
      faviconUrl: null,
      ...bookmark,
    },
  };
}

describe("공유 주소 (ADR-025)", () => {
  it("AC-01: slug는 영문·숫자 10자이고 매번 다르다", () => {
    const slugs = Array.from({ length: 200 }, createSlug);
    expect(slugs.every(isSlug)).toBe(true);
    expect(new Set(slugs).size).toBe(200);
  });

  it("AC-12: 길이나 글자가 다르면 slug가 아니다", () => {
    for (const bad of ["", "abc", "a".repeat(11), "abcdefghi-", "가나다"]) {
      expect(isSlug(bad)).toBe(false);
    }
  });

  // 같은 값이 apps/web/src/shared/lib/bucket-art.test.ts에도 있다. 한쪽만 바꾸면 내 화면과 공유 페이지의 표지가 달라진다
  it("AC-08: 표지를 고르지 않은 버킷의 그림 번호는 web과 같은 값이다", () => {
    expect(autoCoverArt("3f2a8c1e-0b7d-4e55-9a61-2d4c8f0e7b13")).toBe(1);
    expect(autoCoverArt("a1b2c3d4-e5f6-4789-8abc-def012345678")).toBe(1);
  });
});

describe("공개 응답의 링크 (FEAT-018)", () => {
  it("AC-09: 정해 둔 값만 있고, 메모 공개가 꺼져 있으면 메모는 null이다", () => {
    const hidden = toPublicLink(record({}, "비밀 메모"), false, thumbnails);
    expect(hidden).toEqual({
      url: "https://www.example.com/a",
      title: "제목",
      siteHost: "example.com",
      thumbnail: {
        url: "/signed/k.png",
        sourceUrl: "https://cdn.example.com/og.png",
      },
      faviconUrl: null,
      note: null,
    });
    expect(toPublicLink(record({}, "메모"), true, thumbnails).note).toBe(
      "메모",
    );
  });

  it("FEAT-020 AC-10·11: 직접 올린 썸네일은 보관 파일만 주고, 파일이 없으면 null이다", () => {
    expect(
      toPublicLink(record({ thumbnailSource: "upload" }), true, thumbnails)
        .thumbnail,
    ).toEqual({ url: "/signed/k.png", sourceUrl: null });
    expect(
      toPublicLink(
        record({ thumbnailSource: "upload", thumbnailStatus: "failed" }),
        true,
        thumbnails,
      ).thumbnail,
    ).toBeNull();
  });

  it("주소에 든 로그인 정보(아이디:비밀번호@)는 빼고 준다", () => {
    expect(
      toPublicLink(
        record({ originalUrl: "https://me:secret@example.com/x?q=1" }),
        true,
        thumbnails,
      ).url,
    ).toBe("https://example.com/x?q=1");
  });
});
