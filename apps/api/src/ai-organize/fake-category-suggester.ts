import { setTimeout as sleep } from "node:timers/promises";
import {
  CategorySuggester,
  type SuggestInput,
  type Suggestion,
} from "./category-suggester.js";

const DELAY_MS = 1200;

// 개발용 가짜(AI_FAKE=true). 요금 없이 화면 흐름을 본다. 제안의 질은 실제 AI와 관계없다:
// 제목·태그에 카테고리 이름이 있으면 그것, 없으면 돌아가며 고르고, 5번째마다 "모르겠음"으로 둔다
export class FakeCategorySuggester extends CategorySuggester {
  readonly enabled = true;

  async suggest(
    { categories, links }: SuggestInput,
    signal: AbortSignal,
  ): Promise<Suggestion[]> {
    await sleep(DELAY_MS, undefined, { signal });
    return links.flatMap((item, link) => {
      const text = `${item.title} ${item.tags.join(" ")}`;
      const named = categories.findIndex((name) => text.includes(name));
      if (named >= 0) return [{ link, category: named }];
      return link % 5 === 4
        ? []
        : [{ link, category: link % categories.length }];
    });
  }
}
