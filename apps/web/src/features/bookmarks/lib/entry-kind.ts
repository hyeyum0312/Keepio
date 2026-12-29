import type { BookmarkResponse } from "@keepio/api-client";

export type EntryKind = BookmarkResponse["kind"];

export const KIND_LABEL: Record<EntryKind, string> = {
  link: "링크",
  memo: "메모",
  image: "이미지",
};

// FEAT-014 AC-01. 내용 전체가 http(s) 주소 하나면 링크, 그 밖의 글은 메모. 빈 칸은 null.
// 입력 중 표시용이고, 저장할 때 서버가 같은 규칙(apps/api …/bookmarks/lib/memo.ts)으로 다시 확인한다
export function textKind(text: string): "link" | "memo" | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return /^https?:\/\/\S+$/i.test(trimmed) && URL.canParse(trimmed)
    ? "link"
    : "memo";
}

// 제목 아래 한 줄: 링크는 사이트, 메모·이미지는 종류(AC-07)
export function entrySubtitle(
  b: Pick<BookmarkResponse, "kind" | "url" | "bodyLength">,
): string {
  if (b.kind === "memo")
    return `메모 · ${(b.bodyLength ?? 0).toLocaleString("ko")}자`;
  if (b.kind === "image") return "이미지 · 직접 올림";
  return URL.parse(b.url ?? "")?.host ?? b.url ?? "";
}
