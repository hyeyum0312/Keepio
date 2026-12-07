"use client";

import { LinkIcon } from "@/features/bookmarks";

const PILL =
  "inline-flex min-h-10 shrink-0 items-center rounded-full bg-primary-foreground/15 px-3.5 text-[13px] whitespace-nowrap focus-visible:focus-ring disabled:opacity-40";

// BKT-02 선택 작업 막대(FEAT-016 AC-17): "N개 선택 · 비교 · 맨 위로 · 다른 버킷에도 넣기 · 카테고리 변경 · 버킷에서 빼기 · ✕".
// 링크 삭제는 없다(내 링크에서만, ADR-018 3번). [비교]는 2~4개일 때만. 맨 위로는 직접 순서일 때만.
// PC는 화면 아래 가운데 알약, 모바일은 하단 탭 자리를 덮고 옆으로 밀어 본다
export function BucketSelectionBar({
  count,
  manual,
  compareMin,
  compareMax,
  onCompare,
  onTop,
  onAddOther,
  onCategory,
  onRemove,
  onClear,
}: {
  count: number;
  manual: boolean;
  compareMin: number;
  compareMax: number;
  onCompare: () => void;
  onTop: () => void;
  onAddOther: () => void;
  onCategory: () => void;
  onRemove: () => void;
  onClear: () => void;
}) {
  const canCompare = count >= compareMin && count <= compareMax;
  const none = count === 0;
  return (
    <div
      role="toolbar"
      aria-label="선택한 링크 작업"
      className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-1.5 overflow-x-auto bg-primary px-3 pt-2.5 pb-5 text-primary-foreground md:sticky md:inset-x-auto md:bottom-6 md:self-center md:overflow-visible md:rounded-full md:py-2 md:pr-2 md:pl-5 md:shadow-[0_8px_24px_var(--shadow-soft)]"
    >
      <strong className="mr-1.5 shrink-0 text-sm">{count}개 선택</strong>
      <button
        type="button"
        onClick={onCompare}
        disabled={!canCompare}
        aria-describedby={canCompare ? undefined : "bucket-compare-hint"}
        className={`${PILL} bg-on-art-surface! font-bold text-on-art`}
      >
        비교
      </button>
      <span id="bucket-compare-hint" className="sr-only">
        2~4개를 골라 주세요
      </span>
      {manual && (
        <button type="button" onClick={onTop} disabled={none} className={PILL}>
          맨 위로
        </button>
      )}
      <button
        type="button"
        onClick={onAddOther}
        disabled={none}
        className={PILL}
      >
        다른 버킷에도 넣기
      </button>
      <button
        type="button"
        onClick={onCategory}
        disabled={none}
        className={PILL}
      >
        카테고리 변경
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={none}
        className={`${PILL} kp-delete-on-primary`}
      >
        버킷에서 빼기
      </button>
      <button
        type="button"
        onClick={onClear}
        aria-label="선택 해제"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full opacity-80 focus-visible:focus-ring"
      >
        <LinkIcon name="close" size={16} />
      </button>
    </div>
  );
}
