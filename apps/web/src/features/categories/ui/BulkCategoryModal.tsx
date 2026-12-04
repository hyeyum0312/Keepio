"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useScrollLock } from "@/shared/lib/useScrollLock";
import { matches, sameName } from "../lib/match";
import type { CreateCategoryResult } from "../model/useCategories";

type Category = { id: string; name: string; bookmarkCount: number };

export function BulkCategoryModal({
  count,
  categories,
  onCreate,
  onApply,
  onClose,
}: {
  count: number;
  categories: Category[];
  onCreate: (name: string) => Promise<CreateCategoryResult>;
  onApply: (categoryId: string) => Promise<string | null>;
  onClose: () => void;
}) {
  useScrollLock();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const found = categories.filter((category) => matches(category.name, query));
  const exact = categories.find((category) => sameName(category.name, query));
  const name = query.trim();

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

  async function create() {
    if (busy || !name) return;
    if (exact) {
      setChosen(exact.id);
      return;
    }
    if (name.length > 20) {
      setError("카테고리 이름은 1~20자로 입력해 주세요.");
      return;
    }
    setBusy(true);
    const result = await onCreate(name);
    setBusy(false);
    if (result.ok) {
      setChosen(result.categoryId);
      setQuery("");
      setError(null);
    } else setError(result.message);
  }

  async function apply() {
    if (!chosen || busy || count > 100) return;
    setBusy(true);
    const message = await onApply(chosen);
    if (message) {
      setError(message);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-surface p-6 text-foreground shadow-[0_8px_24px_var(--shadow-soft)] backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={titleId} className="text-lg font-bold">
            카테고리 변경
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            선택한 링크 {count}개의 카테고리를 변경해요
          </p>
        </div>
        <button
          type="button"
          aria-label="닫기"
          disabled={busy}
          onClick={onClose}
          className="min-h-11 min-w-11 rounded-xl text-muted-foreground focus-visible:focus-ring"
        >
          ✕
        </button>
      </div>
      <label htmlFor={`${titleId}-search`} className="sr-only">
        카테고리 검색
      </label>
      <input
        id={`${titleId}-search`}
        autoFocus
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setError(null);
        }}
        placeholder="카테고리 검색"
        className="mt-5 min-h-11 w-full kp-field text-sm"
      />
      <div
        className="mt-3 max-h-56 overflow-y-auto"
        role="group"
        aria-label="카테고리 목록"
      >
        {found.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={chosen === category.id}
            disabled={busy}
            onClick={() => {
              setChosen(category.id);
              setError(null);
            }}
            className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-sm focus-visible:focus-ring ${chosen === category.id ? "bg-chip-on font-semibold text-chip-on-foreground" : "hover:bg-muted"}`}
          >
            <span>{category.name}</span>
            <span>{category.bookmarkCount}</span>
          </button>
        ))}
        {found.length === 0 && (
          <p className="px-3 py-3 text-sm text-muted-foreground">
            일치하는 카테고리가 없어요.
          </p>
        )}
      </div>
      {name && !exact && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void create()}
          className="mt-2 min-h-11 w-full rounded-xl border border-dashed border-border px-3 text-left text-sm font-medium focus-visible:focus-ring disabled:opacity-50"
        >
          + 새 카테고리 &quot;{name}&quot; 만들기
        </button>
      )}
      {count > 100 && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          한 번에 100개까지 변경할 수 있어요.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="min-h-11 rounded-xl bg-muted px-4 text-sm focus-visible:focus-ring"
        >
          취소
        </button>
        <button
          type="button"
          disabled={!chosen || busy || count > 100}
          onClick={() => void apply()}
          className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:focus-ring disabled:opacity-50"
        >
          {busy ? "변경 중…" : "변경"}
        </button>
      </div>
    </dialog>
  );
}
