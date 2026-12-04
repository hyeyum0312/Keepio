"use client";

import { useBookmarksControllerUpdate } from "@keepio/api-client";
import { useState } from "react";
import { submit } from "@/shared/lib/server-message";
import { useInvalidateBookmarkLists } from "../model/useBookmarkPages";

export const STAR_PATH =
  "M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z";

// 켜짐: 윤곽도 채움과 같은 노랑 + 굵은 둥근 선으로 모서리를 조금 둥글게(2026-12-04 사용자 요청). 꺼짐: 윤곽만
export function StarIcon({ on, size = 20 }: { on: boolean; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={on ? "var(--favorite-fill)" : "none"}
      stroke={on ? "var(--favorite-fill)" : "currentColor"}
      strokeWidth={on ? 2.4 : 1.6}
      strokeLinejoin="round"
      strokeLinecap="round"
      className="shrink-0"
    >
      <path d={STAR_PATH} />
    </svg>
  );
}

// FEAT-015 AC-01. 목록 줄·카드의 ★(메뉴 안에 넣지 않고 한 번에 켜고 끈다, 2026-12-01 사용자 결정).
// 누르면 바로 모양을 바꾸고(낙관적), 실패하면 되돌리고 서버 문구를 알린다. 성공하면 목록·칩 수를 다시 받는다
export function FavoriteButton({
  id,
  label,
  favorite,
  onError,
  overlay = false,
}: {
  id: string;
  // 스크린 리더용 대상 이름(링크 제목)
  label: string;
  favorite: boolean;
  onError: (message: string) => void;
  overlay?: boolean;
}) {
  const update = useBookmarksControllerUpdate();
  const invalidate = useInvalidateBookmarkLists();
  const [shown, setShown] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const on = shown ?? favorite;

  async function toggle() {
    if (busy) return;
    const next = !on;
    setShown(next);
    setBusy(true);
    const r = await submit(
      () => update.mutateAsync({ id, data: { favorite: next } }),
      (res) => res.status === 200,
    );
    if (r.ok) await invalidate();
    else onError(r.message);
    setShown(null);
    setBusy(false);
  }

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`즐겨찾기: ${label}`}
      onClick={() => void toggle()}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:focus-ring ${overlay ? "bg-surface/95 shadow-[0_1px_3px_var(--shadow-soft)] hover:bg-surface" : "hover:bg-muted"} ${
        on ? "text-favorite" : "text-muted-foreground hover:text-favorite"
      }`}
    >
      <StarIcon on={on} />
    </button>
  );
}
