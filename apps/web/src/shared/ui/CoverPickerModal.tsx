"use client";

import Image from "next/image";
import { useState } from "react";
import {
  BUCKET_ART,
  DEFAULT_BUCKET_ART,
  bucketCover,
} from "@/shared/lib/bucket-art";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Modal } from "./Modal";

// 버킷 ⋯ 메뉴(BKT-01·02)와 공유 관리(BKT-02-M2)의 "표지 바꾸기": 중성 아트 8장 중 하나 또는 "자동"(버킷 ID로 정한 그림). 이미지 올리기는 D-28
export function CoverPickerModal({
  bucket,
  onSave,
  onClose,
}: {
  bucket: { id: string; coverArt: number | null };
  onSave: (coverArt: number | null) => Promise<string | null>;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<number | null>(bucket.coverArt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (chosen === bucket.coverArt) {
      onClose();
      return;
    }
    setBusy(true);
    const message = await onSave(chosen);
    setBusy(false);
    if (message) setError(message);
  }

  const options: { value: number | null; src: string; label: string }[] = [
    {
      value: null,
      src: bucketCover({ id: bucket.id, coverArt: null }),
      label: "자동",
    },
    ...DEFAULT_BUCKET_ART.map((art, i) => ({
      value: i,
      src: BUCKET_ART[art],
      label: `표지 ${i + 1}`,
    })),
  ];

  return (
    <Modal
      title="표지 바꾸기"
      description="중성 톤 그림 중에서 골라요."
      onClose={() => !busy && onClose()}
      wide
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={BUTTON_SECONDARY}
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy}
            className={BUTTON_PRIMARY}
          >
            {busy ? "저장 중…" : "저장"}
          </button>
        </>
      }
    >
      <div
        role="radiogroup"
        aria-label="표지"
        className="grid grid-cols-3 gap-3"
      >
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={chosen === option.value}
            aria-label={option.label}
            onClick={() => setChosen(option.value)}
            className="group relative aspect-16/10 overflow-hidden rounded-xl focus-visible:focus-ring aria-checked:ring-3 aria-checked:ring-chip-on"
          >
            <Image
              src={option.src}
              alt=""
              fill
              sizes="140px"
              className="object-cover"
            />
            {option.value === null && (
              <span className="kp-on-image absolute inset-x-0 bottom-0 bg-black/35 py-1 text-xs font-bold">
                자동
              </span>
            )}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </Modal>
  );
}
