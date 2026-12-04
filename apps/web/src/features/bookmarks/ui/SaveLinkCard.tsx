import type { ReactNode } from "react";
import { SaveBookmarkForm } from "./SaveBookmarkForm";

// 링크 저장 카드(공통 컴포넌트). 홈 PC와 내 링크가 같은 모양을 쓴다.
// 2026-12-04: 테두리 없이 그림자(최근 추가한 링크 카드와 같은 그림자, 사용자 요청). 다크는 면 색 차이로 뜬다
// 2026-12-01: 홈 v3 시안 카드(흰 면 + 얇은 테두리, 제목 "링크 저장" + 초록 안내 한 줄) + 토스 느낌의 채운 칸·둥근 [저장](사용자 요청).
// note: 제목 아래 안내 문구, action: 오른쪽 아래 보조 버튼(예: 닫기)
// onClose(내 링크의 펼친 카드, 2026-12-01): 오른쪽 위 ✕ · Esc로 닫는다. onSaved: 저장에 성공하면 그 링크 ID로(예: 접기, 홈 최근 추가한 링크)
export function SaveLinkCard({
  note = "링크를 붙여넣으면 제목과 썸네일을 알아서 가져와요.",
  action,
  onClose,
  onSaved,
  autoFocus = false,
  defaultUrl,
}: {
  note?: ReactNode;
  action?: ReactNode;
  onClose?: () => void;
  onSaved?: (bookmarkId: string) => void;
  autoFocus?: boolean;
  defaultUrl?: string;
}) {
  return (
    <section
      aria-labelledby="save-card-title"
      onKeyDown={(e) => {
        // 안쪽(카테고리 고르기 등)이 이미 처리한 Esc는 넘긴다
        if (onClose && e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          onClose();
        }
      }}
      className="relative rounded-[18px] bg-save-card shadow-[0_1px_2px_var(--shadow-soft),0_8px_24px_var(--shadow-soft)] md:rounded-[20px]"
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="링크 저장 닫기"
          className="absolute top-3 right-3 inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
      <div className="flex flex-col px-4 pt-[18px] pb-4 md:px-7 md:pt-6 md:pb-[22px]">
        <h2
          id="save-card-title"
          className="mb-0.5 text-lg font-bold md:text-xl"
        >
          링크 저장
        </h2>
        {/* 안내 한 줄은 일반 보조 글자색(2026-12-04: 초록 굵은 글씨가 AI스럽다는 사용자 의견) */}
        {note && (
          <div className="mb-3.5 text-[13px] text-muted-foreground md:mb-[18px] md:text-sm">
            {note}
          </div>
        )}
        <SaveBookmarkForm
          large
          onSaved={onSaved}
          autoFocus={autoFocus}
          defaultUrl={defaultUrl}
        />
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
