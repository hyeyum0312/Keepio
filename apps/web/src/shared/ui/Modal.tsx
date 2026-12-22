"use client";

import { useEffect, useId, useRef } from "react";
import { useScrollLock } from "@/shared/lib/useScrollLock";

// 공용 모달 틀(버킷·공유 페이지, BulkCategoryModal·ConfirmDialog와 같은 <dialog> 방식).
// Esc는 onClose로 넘긴다(바뀐 게 있으면 부른 쪽이 확인을 띄운다). 열려 있는 동안 뒤 화면 스크롤을 막는다
export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useScrollLock();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (element.showModal) element.showModal();
    else element.open = true;
    return () => {
      if (element.close) element.close();
      else element.open = false;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-3xl bg-surface p-6 text-foreground shadow-[0_8px_24px_var(--shadow-soft)] backdrop:bg-black/40 ${
        wide ? "max-w-lg" : "max-w-md"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:focus-ring"
        >
          ✕
        </button>
      </div>
      <div className="mt-5">{children}</div>
      {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
    </dialog>
  );
}

export const BUTTON_SECONDARY =
  "min-h-11 rounded-xl bg-muted px-4 text-sm font-medium focus-visible:focus-ring disabled:opacity-50";
export const BUTTON_PRIMARY =
  "min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:focus-ring disabled:opacity-50";
