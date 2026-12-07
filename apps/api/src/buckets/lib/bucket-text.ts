// FEAT-016 AC-03·04·15. 버킷 이름·설명·버킷 메모 정리. 길이는 글자(코드 포인트) 수로 센다(DB VARCHAR와 같은 기준)
export const MAX_BUCKET_TITLE = 40;
export const MAX_BUCKET_DESCRIPTION = 200;
export const MAX_BUCKET_NOTE = 500;
export const MAX_BUCKETS_PER_USER = 200;
export const MAX_ITEMS_PER_BUCKET = 500;
export const BUCKET_COVER_ART_COUNT = 8;

function length(value: string): number {
  return Array.from(value).length;
}

// 앞뒤 공백을 지우고 1~40자. 범위를 벗어나면 null
export function toBucketTitle(input: string): string | null {
  const title = input.trim();
  const n = length(title);
  return n >= 1 && n <= MAX_BUCKET_TITLE ? title : null;
}

// 비었거나 공백뿐이면 값 없음(null). 너무 길면 undefined(거부)
export function toOptionalText(
  input: string | null | undefined,
  max: number,
): string | null | undefined {
  if (input === null || input === undefined) return null;
  const text = input.trim();
  if (text === "") return null;
  return length(text) <= max ? text : undefined;
}
