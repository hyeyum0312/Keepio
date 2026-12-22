// 글자 수(이모지는 한 글자, 서버와 같은 기준)
export function charCount(value: string): number {
  return Array.from(value).length;
}
