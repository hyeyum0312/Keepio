// FEAT-014. 메모 본문·제목 규칙과 저장할 때의 종류 판단
export const MAX_MEMO_LENGTH = 20_000;
export const MEMO_PREVIEW_LENGTH = 300;
const MAX_MEMO_TITLE_LENGTH = 100;

// 앞뒤 공백만 없애고 나머지는 붙여 넣은 그대로. PostgreSQL text가 받지 않는 NUL 문자는 뺀다
export function normalizeMemo(raw: string): string {
  return raw.replaceAll("\0", "").trim();
}

// AC-01. 내용 전체가 http(s) 주소 하나인가. 화면의 판단(apps/web …/bookmarks/lib/entry-kind.ts)과 같은 규칙이다
export function isSingleUrl(text: string): boolean {
  const trimmed = text.trim();
  return /^https?:\/\/\S+$/i.test(trimmed) && URL.canParse(trimmed);
}

// AC-03. 제목을 비운 메모는 본문 첫 줄(마크다운 머리 기호 제외)을 제목으로 보여 준다.
// 기호뿐인 줄은 건너뛰고, 모두 기호뿐이면 첫 줄 그대로
export function memoTitle(body: string): string {
  const lines = body.split(/\r?\n/).filter((line) => line.trim() !== "");
  const title =
    lines
      .map((line) => line.replace(/^\s*(?:(?:#{1,6}|[-*>])\s+)+/, "").trim())
      .find((line) => /[\p{L}\p{N}]/u.test(line)) ??
    lines[0]?.trim() ??
    "";
  return cut(title, MAX_MEMO_TITLE_LENGTH);
}

export function memoPreview(body: string): string {
  return cut(body, MEMO_PREVIEW_LENGTH);
}

// 이모지 등 두 칸짜리 글자의 가운데를 자르지 않는다
function cut(text: string, max: number): string {
  return text.slice(0, max).replace(/[\uD800-\uDBFF]$/, "");
}
