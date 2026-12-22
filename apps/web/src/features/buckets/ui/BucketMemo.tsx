"use client";

import { useId, useState } from "react";
import { LinkIcon } from "@/features/bookmarks";
import { charCount } from "@/shared/lib/char-count";

const NOTE_MAX = 500;

// FEAT-016 AC-15. 이 버킷에서만 보이는 링크 메모(BKT-02).
// 비어 있으면 "+ 메모", 있으면 회색 칸. 누르면 그 자리에서 입력칸([취소] [저장], ⌘Enter 저장, Esc 취소).
// 편집 중인지는 부모가 갖는다(⋯ 메뉴의 "메모 쓰기"로도 연다)
export function BucketMemo({
  title,
  note,
  editing,
  compact = false,
  isPublic = false,
  onEdit,
  onCancel,
  onSave,
}: {
  // 링크 제목(입력칸 이름)
  title: string;
  note: string | null;
  editing: boolean;
  // 모바일·카드형: 저장된 메모를 한 줄로 줄여 보인다
  compact?: boolean;
  // 공유 페이지에 메모를 공개 중인지(FEAT-018)
  isPublic?: boolean;
  onEdit: () => void;
  onCancel: () => void;
  // 실패하면 서버 문구
  onSave: (note: string) => Promise<string | null>;
}) {
  if (editing) {
    return (
      <MemoEditor
        title={title}
        initial={note ?? ""}
        isPublic={isPublic}
        onCancel={onCancel}
        onSave={onSave}
      />
    );
  }
  if (!note) {
    return (
      <button
        type="button"
        onClick={onEdit}
        aria-label={`메모 쓰기: ${title}`}
        className="-ml-2.5 inline-flex min-h-9 items-center gap-1.5 self-start rounded-full px-2.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring"
      >
        <LinkIcon name="plus" size={14} />
        메모
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`메모 수정: ${title}`}
      className="mt-1 flex w-full items-start gap-2 rounded-xl bg-muted px-3 py-2.5 text-left text-[13px] leading-relaxed text-foreground/85 hover:bg-border-subtle focus-visible:focus-ring"
    >
      <span className="mt-0.5 text-muted-foreground">
        <LinkIcon name="pencil" size={14} />
      </span>
      <span
        className={
          compact
            ? "min-w-0 truncate"
            : "min-w-0 break-words whitespace-pre-wrap"
        }
      >
        {note}
      </span>
    </button>
  );
}

function MemoEditor({
  title,
  initial,
  isPublic,
  onCancel,
  onSave,
}: {
  title: string;
  initial: string;
  isPublic: boolean;
  onCancel: () => void;
  onSave: (note: string) => Promise<string | null>;
}) {
  const id = useId();
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = charCount(value.trim());

  async function save() {
    if (busy || count > NOTE_MAX) return;
    if (value.trim() === initial.trim()) {
      onCancel();
      return;
    }
    setBusy(true);
    setError(null);
    const message = await onSave(value);
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <div className="mt-1 flex flex-col gap-2">
      <label htmlFor={id} className="sr-only">
        이 버킷 메모: {title}
      </label>
      <textarea
        id={id}
        autoFocus
        value={value}
        rows={3}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void save();
          } else if (e.key === "Escape") {
            // 목록의 Esc(선택 풀기)보다 먼저 입력만 닫는다
            e.stopPropagation();
            onCancel();
          }
        }}
        placeholder="고른 이유, 다른 것과 다른 점을 적어 두세요"
        className="w-full resize-none kp-field py-2.5 text-sm leading-relaxed"
      />
      <div className="flex items-center gap-1.5">
        <span
          className={`flex-1 text-xs ${count > NOTE_MAX ? "text-destructive" : "text-muted-foreground"}`}
        >
          {isPublic ? "공유 페이지에도 보여요" : "이 버킷에서만 보여요"} ·{" "}
          {count}/{NOTE_MAX}
        </span>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="min-h-9 rounded-full bg-muted px-3.5 text-[13px] font-semibold focus-visible:focus-ring"
        >
          취소
        </button>
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy || count > NOTE_MAX}
          className="min-h-9 rounded-full bg-primary px-4 text-[13px] font-bold text-primary-foreground focus-visible:focus-ring disabled:opacity-50"
        >
          {busy ? "저장 중…" : "저장"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
