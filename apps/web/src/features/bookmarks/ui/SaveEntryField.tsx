"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { type EntryKind, KIND_LABEL } from "../lib/entry-kind";
import { withRo } from "@/shared/lib/josa";
import { LinkIcon } from "./LinkIcons";

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const ICONS = { link: "link", memo: "note", image: "image" } as const;

// SAVE-01 저장 칸(FEAT-014 AC-01·04·05): 글·주소는 늘어나는 textarea 하나, 이미지를 넣으면 미리보기 + ✕로 바뀐다.
// 종류는 부모가 정해 넘긴다(아이콘·아래 표시). 이미지는 붙여넣기·끌어 놓기·버튼 세 길로 들어온다
export function SaveEntryField({
  text,
  onTextChange,
  image,
  onImage,
  kind,
  disabled,
  invalid,
  describedBy,
  autoFocus,
}: {
  text: string;
  onTextChange: (text: string) => void;
  image: { file: File; preview: string } | null;
  onImage: (file: File | null) => void;
  kind: EntryKind | null;
  disabled: boolean;
  invalid: boolean;
  describedBy?: string;
  autoFocus: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // 내용 높이만큼 늘린다. 최대 높이(6줄쯤)는 CSS가 막고 그 뒤로는 안에서 스크롤
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    // 테두리는 scrollHeight에 들어 있지 않다
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [text, image]);

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    const withModifier = e.metaKey || e.ctrlKey;
    // 손가락 기기는 Enter가 늘 줄바꿈이고 [저장]으로만 저장한다
    const touch = !!window.matchMedia?.("(pointer: coarse)").matches;
    if (!withModifier && (touch || e.shiftKey || kind === "memo")) return;
    e.preventDefault();
    e.currentTarget.form?.requestSubmit();
  }

  function onPaste(e: React.ClipboardEvent) {
    // 표·문서 앱은 글과 그림을 함께 복사한다. 글이 있으면 글로 받는다
    if (e.clipboardData.getData("text/plain")) return;
    const file = firstFile(e.clipboardData.files);
    if (!file) return;
    e.preventDefault();
    onImage(file);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div
        className="relative"
        onDragOver={(e) => {
          if (disabled || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(e) => {
          if (disabled || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragging(false);
          const file = firstFile(e.dataTransfer.files);
          if (file) onImage(file);
        }}
      >
        {image ? (
          <div
            className={`flex items-center gap-3 rounded-2xl border-2 bg-save-field p-2 md:rounded-[20px] md:border ${invalid ? "border-destructive" : "border-transparent"}`}
          >
            <span className="relative h-18 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
              <Image
                src={image.preview}
                alt="저장할 이미지 미리보기"
                fill
                unoptimized
                className="object-contain"
              />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm">
              {image.file.name}
            </span>
            <button
              type="button"
              onClick={() => onImage(null)}
              disabled={disabled}
              aria-label="이미지 빼기"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring disabled:opacity-50"
            >
              <LinkIcon name="close" size={18} />
            </button>
          </div>
        ) : (
          <>
            <label htmlFor="field-entry" className="sr-only">
              저장할 링크나 글
            </label>
            <span className="pointer-events-none absolute top-[18px] left-4 text-muted-foreground md:top-2.5">
              <LinkIcon name={kind ? ICONS[kind] : "plus"} size={20} />
            </span>
            <textarea
              ref={box}
              id="field-entry"
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              readOnly={disabled}
              autoFocus={autoFocus}
              rows={1}
              placeholder="링크나 글을 붙여넣으세요"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className={`block max-h-44 min-h-14 w-full resize-none overflow-y-auto rounded-2xl border-2 bg-save-field py-3.5 pr-14 pl-11 text-[17px] leading-6 break-words text-foreground outline-none placeholder:text-muted-foreground focus:border-save-line focus:bg-surface md:max-h-[138px] md:min-h-10 md:rounded-[20px] md:border md:py-[9px] md:pr-12 md:pl-[42px] md:text-sm md:leading-5 ${
                dragging
                  ? "border-dashed border-save-line"
                  : invalid
                    ? "border-destructive"
                    : "border-transparent"
              }`}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={disabled}
              aria-label="이미지 고르기"
              title="이미지 고르기"
              className="absolute top-1.5 right-1.5 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring disabled:opacity-50 md:top-0.5 md:right-0.5 md:size-9"
            >
              <LinkIcon name="image" size={20} />
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={IMAGE_ACCEPT}
              hidden
              aria-label="저장할 이미지 파일"
              onChange={(e) => {
                const file = firstFile(e.target.files);
                e.target.value = "";
                if (file) onImage(file);
              }}
            />
          </>
        )}
      </div>
      {/* 자리는 늘 두어 스크린 리더가 바뀐 종류를 읽게 한다 */}
      <p
        aria-live="polite"
        className={kind ? "px-1 text-caption text-muted-foreground" : "sr-only"}
      >
        {kind && `${withRo(KIND_LABEL[kind])} 저장`}
        {kind === "memo" && (
          <span className="hidden md:inline [@media(pointer:coarse)]:hidden!">
            {" · ⌘ 또는 Ctrl+Enter로 바로 저장"}
          </span>
        )}
      </p>
    </div>
  );
}

function firstFile(files: FileList | null | undefined): File | null {
  return files?.[0] ?? null;
}
