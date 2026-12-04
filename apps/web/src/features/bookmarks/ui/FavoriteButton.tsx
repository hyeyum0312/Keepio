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

// 켤 때 ★ 오른쪽 위에 반짝이는 작은 별 3개(★ 20px의 약 절반). 위치(px, ★ 기준)·크기·시작 지연(ms).
// 44px 동그란 호버 영역 밖까지 조금 나가도 된다(2026-12-04 사용자 요청: 더 크게)
const SPARKLES = [
  { top: -13, right: -13, size: 11, delay: 0 },
  { top: -20, right: 0, size: 9, delay: 180 },
  { top: -1, right: -20, size: 8, delay: 360 },
] as const;

// FEAT-015 AC-01. 목록 줄·카드의 ★(메뉴 안에 넣지 않고 한 번에 켜고 끈다, 2026-12-01 사용자 결정).
// 켜면 ★이 2초 동안 둥둥 떠다니고(kp-star-float) 오른쪽 위에 작은 별 3개가 반짝였다 사라진다(kp-sparkle). 끌 때는 아무 동작 없음. 동작 줄이기 설정이면 둘 다 없다.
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
  // 켤 때만 ★이 2초 둥둥 떠다닌다(2026-12-04 사용자 요청). 끄거나 실패하면 멈춘다
  const [floating, setFloating] = useState(false);
  const on = shown ?? favorite;

  async function toggle() {
    if (busy) return;
    const next = !on;
    setShown(next);
    // 동작 줄이기 설정이면 효과를 켜지 않는다(animationend가 오지 않아 상태가 남지 않게)
    setFloating(
      next && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    );
    setBusy(true);
    const r = await submit(
      () => update.mutateAsync({ id, data: { favorite: next } }),
      (res) => res.status === 200,
    );
    if (r.ok) await invalidate();
    else {
      setFloating(false);
      onError(r.message);
    }
    setShown(null);
    setBusy(false);
  }

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`즐겨찾기: ${label}`}
      onClick={() => void toggle()}
      // 반짝이는 동안에는 회색 호버 면을 두지 않는다(2026-12-04 사용자 요청)
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:focus-ring ${overlay ? "bg-surface/95 shadow-[0_1px_3px_var(--shadow-soft)] hover:bg-surface" : floating ? "" : "hover:bg-muted"} ${
        on ? "text-favorite" : "text-muted-foreground hover:text-favorite"
      }`}
    >
      {floating ? (
        <span className="relative inline-flex">
          <span
            className="kp-star-float"
            onAnimationEnd={(e) => {
              // 반짝이(자식)의 animationend는 무시하고 ★ 자신의 것만 본다
              if (e.target === e.currentTarget) setFloating(false);
            }}
          >
            <StarIcon on={on} />
          </span>
          {/* 오른쪽 위에 ★의 약 절반 크기 별 3개가 호버 원 밖까지 조금 나가며 차례로 반짝였다 사라진다(2026-12-04 사용자 요청) */}
          {SPARKLES.map((sp, i) => (
            <svg
              key={i}
              aria-hidden="true"
              width={sp.size}
              height={sp.size}
              viewBox="0 0 24 24"
              fill="var(--favorite-fill)"
              className="kp-sparkle pointer-events-none absolute"
              style={{
                top: sp.top,
                right: sp.right,
                animationDelay: `${sp.delay}ms`,
              }}
            >
              <path d={STAR_PATH} />
            </svg>
          ))}
        </span>
      ) : (
        <StarIcon on={on} />
      )}
    </button>
  );
}
