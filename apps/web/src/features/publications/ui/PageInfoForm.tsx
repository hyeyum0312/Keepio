"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { bucketCover } from "@/shared/lib/bucket-art";
import {
  BUCKET_DESCRIPTION_MAX,
  BUCKET_TITLE_MAX,
} from "@/shared/lib/bucket-limits";
import { charCount } from "@/shared/lib/char-count";
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from "@/shared/ui/Modal";
import type { BucketInfoInput, SharedBucket } from "../model/usePublications";

// FEAT-020 AC-01~04. 공유 관리 창의 "페이지 정보". 버킷 자체를 고치므로 버킷에도 똑같이 바뀐다.
// 글은 [저장]을 눌러야 공개된다(쓰는 도중의 값이 보이지 않게)
export function PageInfoForm({
  bucket,
  onSave,
  onDirtyChange,
  onPickCover,
}: {
  // 마지막으로 저장된 값
  bucket: SharedBucket;
  // 실패하면 서버 문구, 성공하면 null
  onSave: (changes: BucketInfoInput) => Promise<string | null>;
  onDirtyChange: (dirty: boolean) => void;
  onPickCover: () => void;
}) {
  const id = useId();
  const saved = { title: bucket.title, description: bucket.description ?? "" };
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = {
    title: draft.title.trim(),
    description: draft.description.trim(),
  };
  const titleCount = charCount(next.title);
  const descriptionCount = charCount(next.description);
  const dirty = isDirty(draft, saved);
  const valid =
    titleCount >= 1 &&
    titleCount <= BUCKET_TITLE_MAX &&
    descriptionCount <= BUCKET_DESCRIPTION_MAX;

  function edit(value: typeof draft) {
    setDraft(value);
    setDone(false);
    onDirtyChange(isDirty(value, saved));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!dirty || !valid || busy) return;
    // 바뀐 항목만 보내 다른 탭에서 고친 값을 덮지 않는다
    const changes: BucketInfoInput = {
      ...(next.title !== saved.title ? { title: next.title } : {}),
      ...(next.description !== saved.description
        ? { description: next.description }
        : {}),
    };
    setBusy(true);
    setError(null);
    const message = Object.keys(changes).length ? await onSave(changes) : null;
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    setDraft(next);
    onDirtyChange(false);
    setDone(true);
  }

  return (
    <section aria-labelledby={`${id}-heading`}>
      <h3 id={`${id}-heading`} className="text-sm font-semibold">
        페이지 정보
      </h3>
      <p className="mt-1 text-[13px] text-muted-foreground">
        고치면 버킷에도 똑같이 바뀌어요.
      </p>
      <div className="mt-3 flex items-center gap-4">
        <span className="relative block aspect-16/10 w-32 shrink-0 overflow-hidden rounded-xl bg-muted">
          <Image
            src={bucketCover(bucket)}
            alt=""
            fill
            sizes="128px"
            className="object-cover"
          />
        </span>
        <button
          type="button"
          onClick={onPickCover}
          className={BUTTON_SECONDARY}
        >
          표지 바꾸기
        </button>
      </div>
      <form
        onSubmit={(e) => void submit(e)}
        className="mt-4 flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-title`} className="text-[13px] font-semibold">
            이름
          </label>
          <input
            id={`${id}-title`}
            value={draft.title}
            disabled={busy}
            onChange={(e) => edit({ ...draft, title: e.target.value })}
            aria-describedby={`${id}-title-count`}
            className="min-h-11 w-full kp-field text-base"
          />
          <Count
            id={`${id}-title-count`}
            count={titleCount}
            max={BUCKET_TITLE_MAX}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${id}-description`}
            className="text-[13px] font-semibold"
          >
            상세정보{" "}
            <span className="font-medium text-muted-foreground">(선택)</span>
          </label>
          <textarea
            id={`${id}-description`}
            value={draft.description}
            disabled={busy}
            onChange={(e) => edit({ ...draft, description: e.target.value })}
            rows={2}
            aria-describedby={`${id}-description-count`}
            className="w-full resize-none kp-field py-3 text-[15px] leading-relaxed"
          />
          <Count
            id={`${id}-description-count`}
            count={descriptionCount}
            max={BUCKET_DESCRIPTION_MAX}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <p aria-live="polite" className="text-[13px] empty:hidden">
          {done ? "저장했어요" : ""}
        </p>
        {dirty && (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                edit(saved);
                setError(null);
              }}
              className={BUTTON_SECONDARY}
            >
              되돌리기
            </button>
            <button
              type="submit"
              disabled={!valid || busy}
              className={BUTTON_PRIMARY}
            >
              {busy ? "저장 중…" : "저장"}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

function isDirty(
  draft: { title: string; description: string },
  saved: { title: string; description: string },
) {
  return draft.title !== saved.title || draft.description !== saved.description;
}

function Count({ id, count, max }: { id: string; count: number; max: number }) {
  return (
    <p
      id={id}
      className={`self-end text-xs ${count > max ? "text-destructive" : "text-muted-foreground"}`}
    >
      {count}/{max}
    </p>
  );
}
