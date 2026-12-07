// 버킷 목록·머리의 "N시간 전"(FEAT-016 AC-06). 화면 표시용 파생 값이라 프론트에서 만든다
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function relativeTime(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  if (diff < MINUTE) return "방금";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}일 전`;
  if (diff < 30 * DAY) return `${Math.floor(diff / (7 * DAY))}주 전`;
  const date = new Date(iso);
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
}

// 글자 수(이모지는 한 글자, 서버와 같은 기준)
export function charCount(value: string): number {
  return Array.from(value).length;
}
