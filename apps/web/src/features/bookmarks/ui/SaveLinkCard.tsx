"use client";

import Image from "next/image";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { SaveBookmarkForm } from "./SaveBookmarkForm";

// 왼쪽 히어로(2026-12-04 사용자 요청: 폼만 있으면 오른쪽이 비어 보여 폼을 오른쪽, 문구·이미지를 왼쪽에).
// 배경은 늘 초록 아트(버킷 아트보드 teal-facet을 4:5로 자른 /save-hero-teal.webp). 접히면 카드 높이에 맞춰 가운데만 보이고,
// "추가 정보"를 펼치면 인스타 피드 비율(4:5)로 늘어나며 문구와 Keepio 캐릭터들이 위에서 떨어진다.
// 1024px 미만에서는 폼 칸이 좁아져 숨긴다(홈 PC 카드·내 링크 펼친 카드 공통). 움직임 줄이기 설정이면 바로 바꾼다
type Drop = {
  color: "yellow" | "red" | "blue" | "tangerine" | "purple";
  h: number;
  left: number;
  top: number;
  rotate: number;
};
// 240×300 칸 기준 자리. 큰 것이 먼저, 작은 것이 조금 늦게 떨어진다
const DROPS: Drop[] = [
  { color: "yellow", h: 60, left: 93, top: 76, rotate: -6 },
  { color: "red", h: 48, left: 160, top: 132, rotate: 9 },
  { color: "blue", h: 38, left: 28, top: 120, rotate: 12 },
  { color: "tangerine", h: 28, left: 167, top: 33, rotate: -10 },
  { color: "purple", h: 18, left: 37, top: 47, rotate: 8 },
];

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function SaveHero({ expanded }: { expanded: boolean }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const dropsRef = useRef<HTMLDivElement>(null);
  const lastTop = useRef<number | null>(null);
  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text) return;
    const top = text.offsetTop;
    const from = lastTop.current;
    lastTop.current = top;
    if (from === null || typeof text.animate !== "function" || reducedMotion())
      return;
    // 문구: 바뀌기 전 자리에서 새 자리로(FLIP). 펼치면 이미지 맨 아래로 내려앉는다
    if (from !== top)
      text.animate(
        [{ transform: `translateY(${from - top}px)` }, { transform: "none" }],
        { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    // 캐릭터: 칸 위에서 차례로 떨어져 살짝 튕긴다
    if (expanded)
      dropsRef.current
        ?.querySelectorAll<HTMLElement>("[data-drop]")
        .forEach((el, i) => {
          const d = DROPS[i];
          el.animate(
            [
              {
                transform: `translateY(${-(d.top + d.h + 24)}px) rotate(0deg)`,
              },
              { transform: `rotate(${d.rotate}deg)` },
            ],
            {
              duration: 620,
              delay: 60 + i * 70,
              easing: "cubic-bezier(0.34, 1.4, 0.64, 1)",
              fill: "backwards",
            },
          );
        });
  }, [expanded]);
  return (
    <div
      className={`relative hidden w-60 shrink-0 flex-col justify-end overflow-hidden rounded-2xl bg-muted lg:flex ${
        expanded ? "aspect-4/5 self-start" : "self-stretch"
      }`}
    >
      <Image
        src="/save-hero-teal.webp"
        alt=""
        aria-hidden="true"
        // 이미 600×750 webp(52KB)라 변환하지 않는다(브랜드 SVG와 같이 unoptimized)
        unoptimized
        fill
        sizes="240px"
        className="object-cover"
      />
      {expanded && (
        <div ref={dropsRef} aria-hidden="true" className="absolute inset-0">
          {DROPS.map((d) => (
            <Image
              key={d.color}
              data-drop=""
              src={`/svg/keepio-${d.color}-symbol-light.svg`}
              alt=""
              unoptimized
              width={Math.round((d.h * 64) / 88)}
              height={d.h}
              className="absolute drop-shadow-lg"
              style={{
                left: d.left,
                top: d.top,
                transform: `rotate(${d.rotate}deg)`,
              }}
            />
          ))}
        </div>
      )}
      {/* 문구를 읽기 쉽게 아래쪽만 어둡게 */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent"
      />
      <p
        ref={textRef}
        className="relative p-5 text-lg leading-snug font-bold text-white"
      >
        내 관심사를
        <br />
        한곳에 모아 관리해요!
      </p>
    </div>
  );
}

// SAVE-01 저장 카드(공통 컴포넌트, 링크·글·이미지 FEAT-014). 홈 PC와 내 링크가 같은 모양을 쓴다.
// 2026-12-04: 테두리 없이 그림자(최근 추가한 링크 카드와 같은 그림자, 사용자 요청). 다크는 면 색 차이로 뜬다
// 2026-12-01: 홈 v3 시안 카드(흰 면 + 얇은 테두리, 제목 "링크 저장" + 초록 안내 한 줄) + 토스 느낌의 채운 칸·둥근 [저장](사용자 요청).
// note: 제목 아래 안내 문구, action: 오른쪽 아래 보조 버튼(예: 닫기)
// onClose(내 링크의 펼친 카드, 2026-12-01): 오른쪽 위 ✕ · Esc로 닫는다. onSaved: 저장에 성공하면 그 링크 ID로(예: 접기, 홈 최근 추가한 링크)
export function SaveLinkCard({
  note = "링크, 글, 이미지를 붙여넣으세요. 알아서 나눠 저장해요.",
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
  const [extraOpen, setExtraOpen] = useState(false);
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
          aria-label="저장 닫기"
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
      <div className="flex gap-6 px-4 pt-[18px] pb-4 md:px-7 md:pt-6 md:pb-[22px]">
        <SaveHero expanded={extraOpen} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2
            id="save-card-title"
            className="mb-0.5 text-lg font-bold md:text-xl"
          >
            저장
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
            onExtraChange={setExtraOpen}
          />
        </div>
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
