"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { BookmarkResponse } from "@keepio/api-client";
import { BookmarkThumb, LinkIcon } from "@/features/bookmarks";
import { type MenuItem, MenuButton } from "./MenuButton";

// BKT-02 버킷 안 링크 한 줄(목록형) 또는 카드(카드형). 줄 모양은 내 링크와 같다(썸네일 안 체크박스·제목·주소·분류 줄).
// 직접 순서일 때만 ⋮⋮ 손잡이와 순번이 보이고, 손잡이로 끌거나 키보드(Space → ↑↓ → Space)로 옮긴다(AC-13·14).
// 버킷 안에서는 버킷 알약을 그리지 않는다. 메모 칸은 부모가 넘긴다
export function BucketItemRow({
  bookmark: b,
  index,
  view,
  manual,
  selected,
  selectAlways,
  onToggle,
  menu,
  memo,
}: {
  bookmark: BookmarkResponse;
  // 0부터. 화면에는 1부터 보인다
  index: number;
  view: "list" | "grid";
  // 직접 순서(손잡이·순번·끌기)
  manual: boolean;
  selected: boolean;
  selectAlways: boolean;
  onToggle: (checked: boolean) => void;
  menu: MenuItem[];
  memo: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging: dragging,
  } = useSortable({ id: b.id, disabled: !manual });
  const style = { transform: CSS.Translate.toString(transform), transition };
  const position = index + 1;

  const handle = manual && (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`순서 바꾸기: ${b.displayTitle} — ${position}번째`}
      aria-roledescription="끌어서 옮기기"
      className={`hidden size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring active:cursor-grabbing md:inline-flex ${
        dragging ? "bg-muted text-foreground" : ""
      }`}
    >
      <LinkIcon name="grip" size={16} />
    </button>
  );

  const thumb = (
    <BookmarkThumb
      pageUrl={b.url}
      faviconUrl={b.faviconUrl}
      thumbnail={b.thumbnail}
      variant={view === "list" ? "row" : "card"}
      select={{
        checked: selected,
        onChange: onToggle,
        label: `선택: ${b.displayTitle}`,
        always: selectAlways,
      }}
    />
  );

  const text = (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <a
        href={b.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block min-w-0 truncate text-base font-bold hover:underline focus-visible:focus-ring max-md:text-sm"
      >
        {b.displayTitle}
      </a>
      <p className="truncate text-sm text-muted-foreground max-md:text-xs">
        {host(b.url)}
      </p>
      {(b.category || b.tags.length > 0) && (
        <ul
          aria-label="분류"
          className="mt-1 flex flex-wrap items-center gap-1.5 max-md:hidden"
        >
          {b.category && (
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-1 text-caption font-medium">
              <LinkIcon name="folder" size={13} />
              {b.category.name}
            </li>
          )}
          {b.tags.map((t) => (
            <li
              key={t.id}
              className="rounded-full bg-muted px-3 py-1 text-caption font-medium"
            >
              #{t.name}
            </li>
          ))}
        </ul>
      )}
      {memo}
    </div>
  );

  const more = (
    <MenuButton
      label={`더보기: ${b.displayTitle}`}
      title={b.displayTitle}
      triggerId={`bucket-row-menu-${b.id}`}
      items={menu}
    />
  );

  if (view === "grid") {
    return (
      <li
        ref={setNodeRef}
        style={style}
        className={`relative flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface ${
          dragging ? "z-10 shadow-[0_12px_32px_var(--shadow-soft)]" : ""
        }`}
      >
        <div className="relative">
          {thumb}
          {manual && (
            <span className="kp-on-image pointer-events-none absolute bottom-2 left-2.5 rounded-full bg-black/45 px-2 py-0.5 text-xs font-bold">
              {position}
            </span>
          )}
          {manual && (
            <span className="absolute top-1 right-1 rounded-lg bg-surface/90">
              {handle}
            </span>
          )}
        </div>
        <div className="flex items-start gap-1 p-3 pr-1 md:p-4 md:pr-2">
          {text}
          {more}
        </div>
      </li>
    );
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`relative flex items-start gap-3 bg-surface px-2 py-3.5 md:gap-3.5 md:px-3 md:py-4 ${
        dragging
          ? "z-10 rounded-2xl shadow-[0_12px_32px_var(--shadow-soft)]"
          : ""
      }`}
    >
      {manual && (
        <div className="flex shrink-0 items-center self-center md:gap-0.5">
          {handle}
          <span
            aria-hidden="true"
            className="w-5 text-center text-[13px] font-bold text-muted-foreground"
          >
            {position}
          </span>
        </div>
      )}
      {thumb}
      {text}
      {more}
    </li>
  );
}

function host(url: string) {
  return URL.parse(url)?.host ?? url;
}
