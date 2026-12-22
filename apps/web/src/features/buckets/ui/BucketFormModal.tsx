"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import {
  BUCKET_DESCRIPTION_MAX as DESCRIPTION_MAX,
  BUCKET_TITLE_MAX as TITLE_MAX,
} from "@/shared/lib/bucket-limits";
import { charCount } from "@/shared/lib/char-count";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Modal } from "@/shared/ui/Modal";

// 만들기 모달의 표지 미리보기(서버가 버킷 ID로 정하므로 만들기 전에는 중성 아트 한 장)
const PREVIEW_ART = "/bucket-art/stone-blend.webp";

// BKT-01 만들기 모달 · BKT-02 "이름·상세정보 수정"(같은 폼). 이름 1~40자(필수), 상세정보 200자.
// 이름이 비면 [만들기]를 누를 수 없고, Enter(이름 칸)로도 만든다. 입력이 있는 채로 닫으면 버릴지 묻는다.
// 길이·중복 판정의 최종 권위는 서버(같은 이름 허용, AC-03). 실패 문구는 서버 message
export function BucketFormModal({
  mode,
  initial = { title: "", description: "" },
  onSubmit,
  onClose,
}: {
  mode: "create" | "edit";
  initial?: { title: string; description: string };
  // 실패하면 서버 문구, 성공하면 null
  onSubmit: (input: {
    title: string;
    description: string;
  }) => Promise<string | null>;
  onClose: () => void;
}) {
  const id = useId();
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const titleCount = charCount(title.trim());
  const descriptionCount = charCount(description.trim());
  const valid =
    titleCount >= 1 &&
    titleCount <= TITLE_MAX &&
    descriptionCount <= DESCRIPTION_MAX;
  const dirty = title !== initial.title || description !== initial.description;

  function close() {
    if (busy) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    const message = await onSubmit({
      title: title.trim(),
      description: description.trim(),
    });
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <Modal title={mode === "create" ? "새 버킷" : "버킷 수정"} onClose={close}>
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-title`} className="text-sm font-semibold">
            이름
          </label>
          <input
            id={`${id}-title`}
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 브랜딩 무드보드"
            aria-describedby={`${id}-title-count`}
            className="min-h-12 w-full kp-field text-base"
          />
          <p
            id={`${id}-title-count`}
            className={`self-end text-xs ${titleCount > TITLE_MAX ? "text-destructive" : "text-muted-foreground"}`}
          >
            {titleCount}/{TITLE_MAX}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label
            htmlFor={`${id}-description`}
            className="text-sm font-semibold"
          >
            상세정보{" "}
            <span className="text-[13px] font-medium text-muted-foreground">
              (선택)
            </span>
          </label>
          <textarea
            id={`${id}-description`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="이 버킷에 무엇을 모을지 한 줄로 적어 두세요"
            aria-describedby={`${id}-description-count`}
            className="w-full resize-none kp-field py-3 text-[15px] leading-relaxed"
          />
          <p
            id={`${id}-description-count`}
            className={`self-end text-xs ${descriptionCount > DESCRIPTION_MAX ? "text-destructive" : "text-muted-foreground"}`}
          >
            {descriptionCount}/{DESCRIPTION_MAX}
          </p>
        </div>
        {mode === "create" && (
          <div className="flex items-center gap-3.5 rounded-2xl bg-muted p-3">
            <span className="relative h-15 w-24 shrink-0 overflow-hidden rounded-xl">
              <Image
                src={PREVIEW_ART}
                alt=""
                fill
                sizes="96px"
                className="object-cover"
              />
            </span>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              표지는 자동으로 정해져요.
              <br />
              만든 뒤 버킷의 ⋯ 메뉴에서 바꿀 수 있어요.
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className={BUTTON_SECONDARY}
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!valid || busy}
            className={BUTTON_PRIMARY}
          >
            {busy
              ? mode === "create"
                ? "만드는 중…"
                : "저장 중…"
              : mode === "create"
                ? "만들기"
                : "저장"}
          </button>
        </div>
      </form>
      {confirmDiscard && (
        <ConfirmDialog
          title="작성 중인 내용을 버릴까요?"
          description="입력한 이름과 상세정보가 저장되지 않아요."
          confirmLabel="버리기"
          busyLabel="닫는 중…"
          onCancel={() => setConfirmDiscard(false)}
          onConfirm={async () => onClose()}
        />
      )}
    </Modal>
  );
}
