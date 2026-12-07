"use client";

import { useEffect, useRef, useState } from "react";
import { LinkIcon } from "@/features/bookmarks";

export type MenuItem = {
  label: string;
  icon: Parameters<typeof LinkIcon>[0]["name"];
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
  // 이 항목 앞에 구분선
  separated?: boolean;
  // 뒤에 붙는 회색 설명(모바일 "2 → 1")
  hint?: string;
  // 모바일 시트에서만(PC는 끌기 손잡이로 옮긴다)
  mobileOnly?: boolean;
};

const ITEM =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm hover:bg-muted focus-visible:focus-ring disabled:opacity-40 max-md:min-h-13 max-md:text-[15px]";

// 버킷 머리·버킷 안 링크 줄의 ⋯ 메뉴. PC는 버튼 아래 작은 메뉴, 모바일은 화면 아래 시트(BKT-02 모바일).
// 바깥 누름·Esc로 닫고 Esc면 버튼으로 포커스를 돌린다. 리스너는 열려 있을 때만 붙인다
export function MenuButton({
  label,
  title,
  items,
  triggerId,
}: {
  // 버튼 이름(화면 읽기): "더보기: 링크 제목"
  label: string;
  // 모바일 시트 머리에 보이는 대상 이름
  title: string;
  items: MenuItem[];
  triggerId?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopImmediatePropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring aria-expanded:bg-muted aria-expanded:text-foreground"
      >
        <LinkIcon name="more" size={20} />
      </button>
      {open && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
          />
          <div
            role="menu"
            aria-label={`${title} 메뉴`}
            className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl bg-surface px-3 pt-2 pb-7 shadow-[0_-8px_24px_var(--shadow-soft)] md:absolute md:inset-x-auto md:top-full md:right-0 md:bottom-auto md:z-20 md:mt-1 md:min-w-52 md:rounded-xl md:border md:border-border-subtle md:p-1 md:pb-1 md:shadow-[0_8px_24px_var(--shadow-soft)]"
          >
            <div
              aria-hidden="true"
              className="mx-auto mt-1 mb-3 h-1 w-10 rounded-full bg-border md:hidden"
            />
            <p className="mx-2 mb-2 truncate text-[15px] font-bold md:hidden">
              {title}
            </p>
            {items.map((item, i) => (
              <div
                key={item.label}
                className={item.mobileOnly ? "md:hidden" : ""}
              >
                {item.separated && i > 0 && (
                  <div
                    role="separator"
                    className="mx-2 my-1 h-px bg-border-subtle"
                  />
                )}
                <button
                  type="button"
                  role="menuitem"
                  autoFocus={i === 0}
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                  className={`${ITEM} ${item.destructive ? "text-destructive" : "text-foreground"}`}
                >
                  <LinkIcon name={item.icon} size={16} />
                  {item.label}
                  {item.hint && (
                    <span className="ml-auto text-[13px] text-muted-foreground">
                      {item.hint}
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
