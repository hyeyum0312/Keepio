"use client";

import type { BookmarkResponse } from "@keepio/api-client";
import { BookmarkThumb } from "./BookmarkThumb";
import { StarIcon } from "./FavoriteButton";

// 홈에서 보여 줄 즐겨찾기 수(PC 한 줄 4개, 넓으면 6개). 모바일은 옆으로 밀어서 본다
export const HOME_FAVORITE_LIMIT = 6;

// FEAT-015 AC-05 홈 "즐겨찾기" 섹션의 썸네일 카드(HOME-02 2026-12-01 시안). 누르면 원본이 새 탭에서 열린다.
// ★은 여기서 끄지 않는다(표시만). 끄고 켜는 곳은 내 링크 줄·카드
export function FavoriteLinks({ items }: { items: BookmarkResponse[] }) {
  return (
    <ul className="-mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 xl:grid-cols-6">
      {items.slice(0, HOME_FAVORITE_LIMIT).map((b) => (
        <li key={b.id} className="w-[46%] shrink-0 snap-start md:w-auto">
          <a
            href={b.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col gap-2 rounded-2xl focus-visible:focus-ring"
          >
            <div className="relative overflow-hidden rounded-[14px] border border-border-subtle">
              <BookmarkThumb
                pageUrl={b.url}
                faviconUrl={b.faviconUrl}
                thumbnail={b.thumbnail}
                variant="card"
              />
              <span className="absolute top-2 right-2 inline-flex size-[26px] items-center justify-center rounded-full bg-surface/95 text-favorite shadow-[0_1px_3px_var(--shadow-soft)]">
                <StarIcon on size={14} />
              </span>
            </div>
            <span className="flex min-w-0 flex-col px-0.5">
              <span className="truncate text-sm font-bold group-hover:underline">
                {b.displayTitle}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {URL.parse(b.url)?.host ?? b.url}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
