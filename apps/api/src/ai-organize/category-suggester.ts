// FEAT-021·ADR-029. AI 회사를 부르는 자리. 회사를 바꿀 때는 이 계약을 지키는 구현만 새로 만든다.
// 여기 있는 값이 외부로 나가는 전부다. 사용자·링크 ID, 전체 주소, 메모는 넣지 않는다(AC-04)
export type SuggestLink = { title: string; site: string; tags: string[] };
export type SuggestInput = { categories: string[]; links: SuggestLink[] };
// 배열의 자리(0부터)로 가리킨다. 확실하지 않은 링크는 넣지 않는다
export type Suggestion = { link: number; category: number };

export abstract class CategorySuggester {
  // 꺼져 있으면 버튼을 그리지 않는다(AC-13)
  abstract readonly enabled: boolean;
  // 값은 검증하지 않은 채로 준다. 서비스가 cleanSuggestions로 거른다(AC-07)
  abstract suggest(
    input: SuggestInput,
    signal: AbortSignal,
  ): Promise<Suggestion[]>;
}

export class DisabledCategorySuggester extends CategorySuggester {
  readonly enabled = false;
  suggest(): Promise<Suggestion[]> {
    return Promise.reject(new Error("AI is disabled"));
  }
}
