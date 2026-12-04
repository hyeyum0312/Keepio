"use client";

import { useEffect, useId, useRef, useState } from "react";
import { withEun, withRo } from "@/shared/lib/josa";
import { useScrollLock } from "@/shared/lib/useScrollLock";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import type { RenameCategoryResult } from "../model/useCategories";
import { CatIcon } from "./CatIcons";

export type ManagedCategory = {
  id: string;
  name: string;
  bookmarkCount: number;
  pinned: boolean;
};

// 서버와 같은 기준(FEAT-008 AC-02)
const MAX_CATEGORY_LENGTH = 20;
const NAME_INVALID_MESSAGE = "카테고리 이름은 1~20자로 입력해 주세요.";

// CAT-01 관리 모달(FEAT-008 AC-05·17). 칩 줄 [관리]로 연다.
// 줄: 핀 · 이름(연필) · 링크 수 · 삭제. 고정한 것이 "고정" 머리글 아래 먼저, 그 아래 "전체"(순서는 서버 값 그대로, AC-14).
// 이름 바꾸기: 이름(옆 연필은 늘 보임, 마우스를 올리면 입력칸처럼 밑줄)을 누르면 그 자리에서 입력칸. Enter·포커스가 나가면 저장, Esc면 취소.
//   비우거나 그대로면 저장하지 않고 닫는다. 같은 이름이 이미 있으면(409) 합치기를 권하고, [합치기]면 merge(AC-05).
// 삭제: 링크 수와 관계없이 확인. 링크가 있으면 지워지지 않고 미분류가 된다.
// 닫기: 바깥 누름·Esc·[닫기]. 저장 중에는 닫지 않는다. 열리면 첫 줄로 포커스, 닫으면 부른 쪽이 [관리]로 돌려놓는다.
export function CategoryManage({
  categories,
  onClose,
  onDelete,
  onPin,
  onRename,
  onMerge,
}: {
  categories: ManagedCategory[];
  onClose: () => void;
  // 실패하면 서버 문구(ADR-009)
  onDelete: (categoryId: string) => Promise<string | null>;
  onPin?: (categoryId: string, pinned: boolean) => Promise<string | null>;
  onRename?: (
    categoryId: string,
    name: string,
  ) => Promise<RenameCategoryResult>;
  onMerge?: (sourceId: string, targetId: string) => Promise<string | null>;
}) {
  const titleId = useId();
  // 열려 있는 동안 뒤 화면 스크롤을 막는다(2026-12-04)
  useScrollLock();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<ManagedCategory | null>(null);
  const [merging, setMerging] = useState<{
    source: ManagedCategory;
    target: ManagedCategory;
    value: string;
  } | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(
    null,
  );
  // 편집 중인 줄. 포커스가 나갈 때(blur) 최신 값을 읽어야 해서 ref를 기준으로 삼고 state는 그리기용
  const [editing, setEditingState] = useState<{
    id: string;
    value: string;
  } | null>(null);
  const editingRef = useRef(editing);
  const saving = useRef(false);
  const merged = useRef(false);
  const firstRow = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const busy = busyId !== null;
  const pinned = categories.filter((c) => c.pinned);
  const rest = categories.filter((c) => !c.pinned);

  function setEditing(next: { id: string; value: string } | null) {
    editingRef.current = next;
    setEditingState(next);
  }

  // 열릴 때 첫 줄로 포커스(마운트 한 번)
  useEffect(() => {
    firstRow.current?.focus();
  }, []);

  function close() {
    if (!busy) onClose();
  }

  // 편집을 마친 줄의 이름으로 포커스를 돌린다. 그 사이 다른 줄 편집을 시작했으면 건드리지 않는다(입력칸 blur → 저장이 나므로)
  function focusName(id: string) {
    requestAnimationFrame(() => {
      if (editingRef.current) return;
      const target = dialog.current?.querySelector<HTMLElement>(
        `[data-rename="${id}"]`,
      );
      (target ?? firstRow.current ?? dialog.current)?.focus();
    });
  }

  // 확인을 닫으면 관리 모달 안으로 포커스를 돌린다
  function cancelConfirm() {
    setConfirming(null);
    requestAnimationFrame(() => (firstRow.current ?? dialog.current)?.focus());
  }

  // Esc: 편집 중이면 입력칸이, 합치기 확인이 열려 있으면 그 확인이 처리한다.
  // 삭제 확인이 열려 있으면 확인만 닫고, 아니면 모달을 닫는다. 포커스 위치와 관계없이 듣는다(해제 경로 있음)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || busy) return;
      if (editingRef.current || merging) return;
      e.preventDefault();
      if (confirming) cancelConfirm();
      else onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  async function run(id: string, task: () => Promise<string | null>) {
    setBusyId(id);
    setError(null);
    const message = await task();
    setBusyId(null);
    if (message) setError({ id, message });
    return !message;
  }

  function startEdit(c: ManagedCategory) {
    setError(null);
    setEditing({ id: c.id, value: c.name });
  }

  function cancelEdit(c: ManagedCategory) {
    setEditing(null);
    setError(null);
    focusName(c.id);
  }

  // Enter·포커스가 나갈 때. 같은 줄을 두 번 저장하지 않게 saving으로 막는다
  async function commitEdit(c: ManagedCategory) {
    const current = editingRef.current;
    if (!onRename || !current || current.id !== c.id || saving.current) return;
    const next = current.value.trim();
    if (next.length === 0 || next === c.name) {
      cancelEdit(c);
      return;
    }
    if (next.length > MAX_CATEGORY_LENGTH) {
      setError({ id: c.id, message: NAME_INVALID_MESSAGE });
      return;
    }
    saving.current = true;
    setBusyId(c.id);
    setError(null);
    const result = await onRename(c.id, next);
    setBusyId(null);
    if (result.ok) {
      setEditing(null);
      saving.current = false;
      focusName(c.id);
      return;
    }
    const target = result.conflictId
      ? categories.find((x) => x.id === result.conflictId)
      : undefined;
    if (target && target.id !== c.id && onMerge) {
      // 입력칸을 먼저 닫는다(닫히며 나는 blur가 다시 저장하지 않게 ref부터 비운다)
      setEditing(null);
      merged.current = false;
      setMerging({ source: c, target, value: next });
    } else {
      setError({ id: c.id, message: result.message });
    }
    saving.current = false;
  }

  async function confirmMerge() {
    if (!merging || !onMerge) return;
    const { source, target } = merging;
    merged.current = true;
    setBusyId(source.id);
    const message = await onMerge(source.id, target.id);
    setBusyId(null);
    if (message) setError({ id: source.id, message });
  }

  // 합치기 확인을 닫을 때: 합쳤으면 합쳐진 줄로, [취소]면 입력하던 이름 그대로 편집으로 돌아간다
  function closeMerge() {
    if (!merging) return;
    const { source, target, value } = merging;
    setMerging(null);
    if (merged.current) focusName(target.id);
    else setEditing({ id: source.id, value });
  }

  function row(c: ManagedCategory, index: number) {
    const rowBusy = busyId === c.id;
    const isEditing = editing?.id === c.id;
    const errorId = `${titleId}-${c.id}-err`;
    const rowError = error?.id === c.id && !confirming && !merging;
    return (
      <li key={c.id} className="flex flex-col gap-1 py-1">
        <div className="flex items-center gap-2">
          {onPin && (
            <button
              ref={index === 0 ? firstRow : undefined}
              type="button"
              aria-pressed={c.pinned}
              aria-label={`${c.name} ${c.pinned ? "고정 해제" : "고정"}`}
              disabled={busy}
              onClick={() => void run(c.id, () => onPin(c.id, !c.pinned))}
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:focus-ring ${
                c.pinned ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <CatIcon name="pin" size={18} />
            </button>
          )}
          {isEditing ? (
            <input
              autoFocus
              type="text"
              aria-label={`${c.name} 새 이름`}
              value={editing.value}
              readOnly={rowBusy}
              aria-invalid={rowError ? true : undefined}
              aria-describedby={rowError ? errorId : undefined}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                setEditing({ id: c.id, value: e.target.value });
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void commitEdit(c);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!rowBusy) cancelEdit(c);
                }
              }}
              onBlur={() => void commitEdit(c)}
              className="min-h-11 min-w-0 flex-1 kp-field text-sm font-medium"
            />
          ) : onRename ? (
            <button
              ref={index === 0 && !onPin ? firstRow : undefined}
              data-rename={c.id}
              type="button"
              disabled={busy}
              onClick={() => startEdit(c)}
              aria-label={`${c.name} 이름 바꾸기`}
              className="group flex min-h-11 min-w-0 flex-1 items-center gap-1.5 border-b border-transparent px-0.5 text-left text-sm font-medium hover:border-input focus-visible:focus-ring disabled:opacity-60"
            >
              <span className="truncate">{c.name}</span>
              <span className="text-muted-foreground group-hover:text-foreground">
                <CatIcon name="pencil" size={14} />
              </span>
            </button>
          ) : (
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {c.name}
            </span>
          )}
          <span className="shrink-0 text-xs text-muted-foreground">
            {rowBusy && (isEditing || merging)
              ? "저장 중…"
              : `링크 ${c.bookmarkCount}개`}
          </span>
          <button
            ref={index === 0 && !onPin && !onRename ? firstRow : undefined}
            type="button"
            disabled={busy || isEditing}
            onClick={() => setConfirming(c)}
            aria-label={`${c.name} 삭제`}
            className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-destructive focus-visible:focus-ring disabled:opacity-50"
          >
            {rowBusy && confirming ? "삭제 중…" : "삭제"}
          </button>
        </div>
        {rowError && (
          <p id={errorId} role="alert" className="text-xs text-destructive">
            {error.message}
          </p>
        )}
      </li>
    );
  }

  const mergeTarget = merging?.target.name ?? "";
  const mergeSource = merging?.source.name ?? "";

  return (
    <div className="fixed inset-0 z-40">
      <div
        aria-hidden="true"
        onClick={close}
        className="kp-backdrop absolute inset-0"
      />
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col gap-3 rounded-t-3xl bg-surface px-5 pt-4 pb-6 shadow-[0_-8px_24px_var(--shadow-soft)] md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[440px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-bold">
            카테고리 관리
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="min-h-11 rounded-lg px-3 text-sm font-medium focus-visible:focus-ring"
          >
            닫기
          </button>
        </div>

        {confirming || merging ? null : (
          <div className="-mx-1 overflow-y-auto px-1">
            {pinned.length > 0 && (
              <>
                <h3 className="pt-1 text-xs font-semibold text-muted-foreground">
                  고정
                </h3>
                <ul>{pinned.map((c, i) => row(c, i))}</ul>
              </>
            )}
            <h3 className="pt-2 text-xs font-semibold text-muted-foreground">
              전체
            </h3>
            <ul>{rest.map((c, i) => row(c, pinned.length + i))}</ul>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          {categories.length}개 · 고정 {pinned.length}
        </p>
      </div>
      {confirming && (
        <ConfirmDialog
          title="카테고리를 삭제할까요?"
          description={
            confirming.bookmarkCount > 0
              ? `‘${confirming.name}’ 카테고리만 삭제해요. 링크 ${confirming.bookmarkCount}개는 지워지지 않고 미분류가 돼요.`
              : `‘${confirming.name}’ 카테고리를 삭제해요.`
          }
          onCancel={cancelConfirm}
          onConfirm={async () => {
            const target = confirming;
            await run(target.id, () => onDelete(target.id));
          }}
        />
      )}
      {merging && (
        <ConfirmDialog
          title={`${withRo(mergeTarget)} 합칠까요?`}
          description={`‘${mergeSource}’의 링크 ${merging.source.bookmarkCount}개가 ‘${withRo(mergeTarget).replace(mergeTarget, `${mergeTarget}’`)} 옮겨지고 ‘${withEun(mergeSource).replace(mergeSource, `${mergeSource}’`)} 사라져요. 태그는 그대로예요.`}
          confirmLabel="합치기"
          busyLabel="합치는 중…"
          tone="primary"
          onCancel={closeMerge}
          onConfirm={confirmMerge}
        />
      )}
    </div>
  );
}
