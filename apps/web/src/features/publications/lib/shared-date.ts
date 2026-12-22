// PUB-01의 "오늘 공유"·"12월 18일 공유". 해가 다르면 연도를 붙인다. 화면 표시용이라 보는 사람의 시간대로 센다
export function sharedDate(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return "오늘";
  const day = `${date.getMonth() + 1}월 ${date.getDate()}일`;
  return date.getFullYear() === now.getFullYear()
    ? day
    : `${date.getFullYear()}년 ${day}`;
}
