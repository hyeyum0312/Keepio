"use client";

import { useId, useState } from "react";
import { BookmarkThumb, useBookmarkPages } from "@/features/bookmarks";
import { useToast } from "@/shared/ui/Toast";
import { useBucketActions } from "../model/useBuckets";

type Scope = "recent" | "uncategorized" | "all";
const SCOPES: { value: Scope; label: string }[] = [
  { value: "recent", label: "최근 저장" },
  { value: "uncategorized", label: "미분류" },
  { value: "all", label: "전체" },
];

// BKT-02 "+ 링크 추가" 패널(FEAT-016 AC-18, ADR-018 4번): 저장한 링크에서 골라 넣기만 한다(새 주소 저장 칸 없음).
// 범위 탭은 내 링크 목록 API를 그대로 쓴다(최근 저장 = 첫 페이지, 미분류·전체 = [더 보기]로 이어 받기).
// 찾기는 받아 온 링크 안에서 제목·주소·태그로 거른다. 이미 이 버킷에 있는 링크는 체크된 채 비활성
export function AddLinksPanel({
  bucketId,
  onClose,
}: {
  bucketId: string;
  onClose: () => void;
}) {
  const id = useId();
  const toast = useToast();
  const actions = useBucketActions();
  const [scope, setScope] = useState<Scope>("recent");
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pages = useBookmarkPages(
    "active",
    scope === "uncategorized" ? { uncategorized: true } : {},
  );
  const all = pages.data?.pages.flatMap((p) => p.items) ?? [];
  const loaded = scope === "recent" ? (pages.data?.pages[0]?.items ?? []) : all;
  const needle = query.trim().toLocaleLowerCase("ko");
  const items = needle
    ? loaded.filter((b) =>
        [b.displayTitle, b.url, ...b.tags.map((t) => t.name)].some((text) =>
          text.toLocaleLowerCase("ko").includes(needle),
        ),
      )
    : loaded;

  async function add() {
    if (chosen.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    const r = await actions.add([bucketId], chosen);
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    toast(`${r.value[0]?.addedCount ?? chosen.length}개 넣었어요`);
    setChosen([]);
    onClose();
  }

  return (
    <section
      id="bucket-add-panel"
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-3 border-y border-border-subtle py-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-base font-bold">
          저장한 링크에서 고르기
        </h2>
        <div role="tablist" aria-label="고를 링크 범위" className="flex gap-1">
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="tab"
              aria-selected={scope === s.value}
              onClick={() => setScope(s.value)}
              className="min-h-10 rounded-full px-3.5 text-sm text-foreground/85 focus-visible:focus-ring aria-selected:bg-primary aria-selected:font-bold aria-selected:text-primary-foreground"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <label htmlFor={`${id}-q`} className="sr-only">
        저장한 링크 찾기
      </label>
      <input
        id={`${id}-q`}
        type="search"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="제목, 주소, 태그로 찾기"
        className="min-h-11 w-full kp-field text-sm"
      />
      <ul
        aria-label="저장한 링크"
        aria-busy={pages.isFetching || undefined}
        className="max-h-96 overflow-y-auto rounded-2xl border border-border-subtle bg-surface px-2 py-1"
      >
        {pages.isPending && (
          <li className="px-2 py-3 text-sm text-muted-foreground">
            불러오는 중이에요…
          </li>
        )}
        {pages.isSuccess && items.length === 0 && (
          <li className="px-2 py-3 text-sm text-muted-foreground">
            {needle ? "일치하는 링크가 없어요." : "고를 링크가 없어요."}
          </li>
        )}
        {items.map((b) => {
          const inBucket = b.buckets.some((x) => x.id === bucketId);
          return (
            <li
              key={b.id}
              className="border-b border-border-subtle last:border-b-0"
            >
              <label
                className={`flex items-center gap-3 rounded-xl px-1 py-2 ${inBucket ? "" : "cursor-pointer hover:bg-muted"}`}
              >
                <input
                  type="checkbox"
                  checked={inBucket || chosen.includes(b.id)}
                  disabled={inBucket || busy}
                  onChange={(e) =>
                    setChosen((list) =>
                      e.target.checked
                        ? [...list, b.id]
                        : list.filter((x) => x !== b.id),
                    )
                  }
                  aria-label={
                    inBucket
                      ? `${b.displayTitle} — 이미 이 버킷에 있음`
                      : `고르기: ${b.displayTitle}`
                  }
                  className="size-5 shrink-0 accent-primary"
                />
                <BookmarkThumb
                  pageUrl={b.url}
                  faviconUrl={b.faviconUrl}
                  thumbnail={b.thumbnail}
                  variant="mini"
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-sm font-semibold ${inBucket ? "text-muted-foreground" : ""}`}
                  >
                    {b.displayTitle}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {URL.parse(b.url)?.host ?? b.url}
                    {inBucket && " · 이미 들어 있음"}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {scope !== "recent" && pages.hasNextPage && (
        <button
          type="button"
          onClick={() => pages.fetchNextPage()}
          disabled={pages.isFetchingNextPage}
          className="min-h-10 self-center rounded-full border border-border px-4 text-sm font-medium focus-visible:focus-ring disabled:opacity-50"
        >
          더 보기
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-full bg-muted px-4 text-sm font-medium focus-visible:focus-ring"
        >
          닫기
        </button>
        <button
          type="button"
          onClick={() => void add()}
          disabled={chosen.length === 0 || busy}
          className="min-h-11 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring disabled:opacity-50"
        >
          {busy
            ? "넣는 중…"
            : chosen.length > 0
              ? `${chosen.length}개 넣기`
              : "넣기"}
        </button>
      </div>
    </section>
  );
}
