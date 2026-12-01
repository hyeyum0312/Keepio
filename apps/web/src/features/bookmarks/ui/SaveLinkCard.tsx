import type { ReactNode } from "react";
import { SaveBookmarkForm } from "./SaveBookmarkForm";

// 링크 저장 카드(공통 컴포넌트). 홈 PC와 내 링크가 같은 모양을 쓴다.
// 2026-12-01: 홈 v3 시안 카드(흰 면 + 얇은 테두리, 제목 "링크 저장" + 초록 안내 한 줄) + 토스 느낌의 채운 칸·둥근 [저장](사용자 요청).
// note: 제목 아래 안내 문구, action: 오른쪽 아래 보조 버튼(예: 닫기)
export function SaveLinkCard({
  note = "링크를 붙여넣으면 제목과 썸네일을 알아서 가져와요.",
  action,
}: {
  note?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="save-card-title"
      className="relative rounded-[18px] border border-border-subtle bg-surface md:rounded-[20px]"
    >
      <div className="flex flex-col px-4 pt-[18px] pb-4 md:px-7 md:pt-6 md:pb-[22px]">
        <h2
          id="save-card-title"
          className="mb-0.5 text-lg font-bold md:text-xl"
        >
          링크 저장
        </h2>
        {note && (
          <div className="mb-3.5 text-[13px] font-medium text-save-line md:mb-[18px] md:text-sm">
            {note}
          </div>
        )}
        <SaveBookmarkForm large />
      </div>
      {/* 닫기 같은 보조 버튼은 "추가 정보" 줄 오른쪽 끝에 띄운다. 줄을 따로 만들지 않아 홈과 내 링크의 카드 모양이 같다 */}
      {action && (
        <div className="absolute right-4 bottom-2 md:right-7 md:bottom-4">
          {action}
        </div>
      )}
    </section>
  );
}
