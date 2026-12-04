"use client";

import type { BookmarkResponse } from "@keepio/api-client";
import { useState } from "react";
import { BookmarkThumb } from "./BookmarkThumb";
import { FavoriteButton } from "./FavoriteButton";

// 홈에서 보여 줄 즐겨찾기 수(PC 한 줄 4개, 넓으면 6개). 모바일은 옆으로 밀어서 본다
export const HOME_FAVORITE_LIMIT = 6;
// 목록 모양(최근 추가한 링크 옆 좁은 칸)에서 보여 줄 수(HOME-02 v4)
export const HOME_FAVORITE_LIST_LIMIT = 5;

// FEAT-015 AC-05 홈 "즐겨찾기" 섹션. 한 개면 가로 줄, 여러 개면 썸네일 카드.
// layout="list"(FEAT-009 AC-14, 2026-12-04): 최근 추가한 링크와 나란히 놓일 때 작은 썸네일 + 제목 세로 목록, 최대 5개.
// 링크와 ★은 각각 독립된 클릭 영역이다.
export function FavoriteLinks({
  items,
  layout = "cards",
}: {
  items: BookmarkResponse[];
  layout?: "cards" | "list";
}) {
  const [error, setError] = useState<string | null>(null);
  if (layout === "list") return <FavoriteList items={items} />;
  const single = items.length === 1;

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <ul
        className={
          single
            ? "flex flex-col"
            : // 흰 카드(p-5) 안: 모바일 가로 밀기는 카드 안쪽 끝까지(2026-12-04)
              "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 xl:grid-cols-6"
        }
      >
        {items.slice(0, HOME_FAVORITE_LIMIT).map((b) => (
          <li
            key={b.id}
            className={
              single
                ? "flex items-center gap-3"
                : "relative w-[46%] shrink-0 snap-start md:w-auto"
            }
          >
            <a
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              className={
                single
                  ? "group flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:focus-ring"
                  : "group flex flex-col gap-2 rounded-2xl focus-visible:focus-ring"
              }
            >
              <div
                className={
                  single
                    ? "w-30 shrink-0 overflow-hidden rounded-xl md:w-40"
                    : "relative overflow-hidden rounded-[14px] border border-border-subtle"
                }
              >
                <BookmarkThumb
                  pageUrl={b.url}
                  faviconUrl={b.faviconUrl}
                  thumbnail={b.thumbnail}
                  variant={single ? "row" : "card"}
                />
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
            <div className={single ? "shrink-0" : "absolute top-1 right-1"}>
              <FavoriteButton
                id={b.id}
                label={b.displayTitle}
                favorite={b.favorite}
                onError={setError}
                overlay={!single}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FavoriteList({ items }: { items: BookmarkResponse[] }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {/* 섹션 흰 카드 안이라 테두리 없이. 줄 hover 면이 카드 안쪽 끝에 맞게 조금 넓힌다 */}
      <ul className="-mx-2.5 flex flex-col">
        {items.slice(0, HOME_FAVORITE_LIST_LIMIT).map((b) => (
          <li
            key={b.id}
            className="flex items-center gap-1 rounded-xl hover:bg-muted/60"
          >
            <a
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl py-2 pl-2.5 focus-visible:focus-ring"
            >
              <BookmarkThumb
                pageUrl={b.url}
                faviconUrl={b.faviconUrl}
                thumbnail={b.thumbnail}
                variant="mini"
              />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-bold group-hover:underline">
                  {b.displayTitle}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {URL.parse(b.url)?.host ?? b.url}
                </span>
              </span>
            </a>
            <div className="shrink-0 pr-1">
              <FavoriteButton
                id={b.id}
                label={b.displayTitle}
                favorite={b.favorite}
                onError={setError}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
