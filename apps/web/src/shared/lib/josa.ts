// 한국어 조사 붙이기. 마지막 글자의 받침으로 고른다. 한글이 아니면(영문·숫자) "(으)로"·"은(는)"처럼 둘 다 적는다
function finalConsonant(word: string): number | null {
  const last = word.trim().slice(-1);
  if (!last) return null;
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return null;
  return (code - 0xac00) % 28;
}

// 받침 없음·ㄹ 받침(8)이면 "로", 그 밖의 받침이면 "으로"
export function withRo(word: string): string {
  const f = finalConsonant(word);
  if (f === null) return `${word}(으)로`;
  return `${word}${f === 0 || f === 8 ? "로" : "으로"}`;
}

// 받침 없으면 "는", 있으면 "은"
export function withEun(word: string): string {
  const f = finalConsonant(word);
  if (f === null) return `${word}은(는)`;
  return `${word}${f === 0 ? "는" : "은"}`;
}

// 받침 없으면 "를", 있으면 "을"
export function withEul(word: string): string {
  const f = finalConsonant(word);
  if (f === null) return `${word}을(를)`;
  return `${word}${f === 0 ? "를" : "을"}`;
}
