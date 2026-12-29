// 약관·방침 글의 모양(FEAT-019). 글은 데이터로 두고 화면은 LegalPage 하나로 그린다
export type LegalBlock =
  | { type: "text"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export interface LegalSection {
  // 다른 화면에서 바로 여는 절만 정한다. 없으면 순서로 만든다
  id?: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  title: string;
  summary: string[];
  sections: LegalSection[];
}

export const EFFECTIVE_DATE = "2026년 12월 31일";
