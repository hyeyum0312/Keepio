// 문자열(ID)로 목록에서 하나를 고른다. 같은 값이면 늘 같은 항목(다시 그려도 깜빡이지 않게)
export function pickBySeed<T>(seed: string, items: readonly T[]): T {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return items[hash % items.length];
}
