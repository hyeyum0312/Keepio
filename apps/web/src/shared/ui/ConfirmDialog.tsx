"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useScrollLock } from "@/shared/lib/useScrollLock";

export function ConfirmDialog({
  title,
  description,
  onCancel,
  onConfirm,
  confirmLabel = "삭제",
  busyLabel = "삭제 중…",
  tone = "destructive",
}: {
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  // 기본은 삭제 확인. 합치기처럼 지우지 않는 확인은 tone="primary"(CAT-01, 2026-12-04)
  confirmLabel?: string;
  busyLabel?: string;
  tone?: "destructive" | "primary";
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  useScrollLock();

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

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      onCancel();
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-surface p-6 text-foreground shadow-[0_8px_24px_var(--shadow-soft)] backdrop:bg-black/40"
    >
      <h2 id={titleId} className="text-lg font-bold">
        {title}
      </h2>
      <p id={descriptionId} className="mt-3 text-sm text-muted-foreground">
        {description}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onCancel}
          className="min-h-11 rounded-xl bg-muted px-4 text-sm font-medium focus-visible:focus-ring"
        >
          취소
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void confirm()}
          className={`min-h-11 rounded-xl px-4 text-sm font-semibold text-primary-foreground focus-visible:focus-ring disabled:opacity-50 ${
            tone === "primary" ? "bg-primary" : "bg-destructive"
          }`}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
