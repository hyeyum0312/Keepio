import type { Suggestion } from "../category-suggester.js";

// AC-07. 보낸 자리와 있는 카테고리만 받는다. 같은 링크가 두 번 나오면 첫 번째만
export function cleanSuggestions(
  raw: Suggestion[],
  linkCount: number,
  categoryCount: number,
): Map<number, number> {
  const picked = new Map<number, number>();
  for (const { link, category } of raw) {
    if (!isIndex(link, linkCount) || !isIndex(category, categoryCount))
      continue;
    if (!picked.has(link)) picked.set(link, category);
  }
  return picked;
}

function isIndex(value: number, length: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < length;
}
