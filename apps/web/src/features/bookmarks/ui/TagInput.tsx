"use client";

import { useId, useState } from "react";
import { Label } from "@/shared/ui/Label";

// FEAT-010 AC-01·02. Enter·쉼표로 칩을 만들고, 빈 입력에서 Backspace로 마지막 칩을 지운다.
// 개수·길이 판정은 서버가 한다(ADR-009). 여기서는 화면에서 같은 이름(대소문자·공백 차이)만 하나로 보인다.
// compact: LINK-03 모달용. 라벨 "태그", 아래 안내 줄 없이 입력칸 안내 글만(2026-12-01 안내 줄이기)
// filled: 저장 폼(토스 느낌, 2026-12-01) — 회색으로 채운 둥근 상자 안에 칩 → 입력칸 순서, 포커스면 초록 테두리.
// PC는 링크 칸과 같은 40px 알약(2026-12-04). 칩이 여러 줄이면 상자가 늘어난다
export function TagInput({
  value,
  onChange,
  draft,
  onDraftChange,
  compact = false,
  filled = false,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  // 저장 버튼을 누를 때 입력 중인 글자도 태그로 넣기 위해 부모가 갖는다
  draft: string;
  onDraftChange: (draft: string) => void;
  compact?: boolean;
  filled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  // 한 화면에 저장 폼과 수정 모달이 함께 있을 수 있어 id를 나눈다
  const inputId = useId();
  const helpId = `${inputId}-help`;

  function commit(raw: string) {
    const next = addTag(value, raw);
    if (next !== value) onChange(next);
    onDraftChange("");
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    // 한글 조합 중 Enter는 글자 확정이라 태그로 만들지 않는다
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (draft.trim()) commit(draft);
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  function onInputChange(v: string) {
    // 붙여넣기로 쉼표가 들어오면 앞부분을 태그로 만든다
    if (v.includes(",")) {
      const parts = v.split(",");
      let next = value;
      for (const part of parts.slice(0, -1)) next = addTag(next, part);
      if (next !== value) onChange(next);
      onDraftChange(parts.at(-1) ?? "");
    } else onDraftChange(v);
  }

  if (filled) {
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={inputId}>
          태그 <span className="font-normal text-muted-foreground">(선택)</span>
        </Label>
        <div
          className={`flex min-h-14 flex-wrap items-center gap-1.5 rounded-2xl border-2 px-3 py-2 md:min-h-10 md:rounded-[20px] md:border md:py-1 md:pr-3 md:pl-1.5 ${
            focused
              ? "border-save-line bg-surface"
              : "border-transparent bg-save-field"
          }`}
        >
          <ul aria-label="추가한 태그" className="contents">
            {value.map((tag) => (
              <li
                key={tag}
                className="inline-flex h-8 items-center gap-1 rounded-[10px] border border-border-subtle bg-surface pr-1 pl-3 text-sm font-medium md:h-7 md:rounded-full md:text-[13px]"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((t) => t !== tag))}
                  aria-label={`태그 ${tag} 삭제`}
                  className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:focus-ring"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
          <input
            id={inputId}
            type="text"
            value={draft}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-describedby={helpId}
            placeholder={value.length === 0 ? "태그를 입력하고 Enter" : ""}
            className="h-8 min-w-24 flex-1 bg-transparent px-1 text-[17px] font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground md:pl-2.5 md:text-sm md:font-normal"
          />
        </div>
        <p id={helpId} className="text-caption text-muted-foreground">
          Enter나 쉼표로 추가 · 최대 10개, 한 개에 30자까지
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className={
          compact ? "text-[13px] font-semibold" : "text-sm font-semibold"
        }
      >
        태그
        {!compact && (
          <span className="font-normal text-muted-foreground"> (선택)</span>
        )}
      </label>
      {/* 태그는 상자 없이 칩만 나열한다(07-BRAND §6, 2026-11-22). 입력칸도 칩 모양이고
          늘 맨 앞에 고정하고 추가한 태그가 그 뒤로 붙는다(2026-11-22 사용자 결정) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          id={inputId}
          type="text"
          value={draft}
          onChange={(e) => {
            const v = e.target.value;
            // 붙여넣기로 쉼표가 들어오면 앞부분을 태그로 만든다
            if (v.includes(",")) {
              const parts = v.split(",");
              let next = value;
              for (const part of parts.slice(0, -1)) next = addTag(next, part);
              if (next !== value) onChange(next);
              onDraftChange(parts.at(-1) ?? "");
            } else onDraftChange(v);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-describedby={compact ? undefined : helpId}
          placeholder={compact ? "Enter로 추가" : "+ 태그"}
          className={`h-8 min-w-26 rounded-full border bg-transparent px-3.5 text-sm outline-none placeholder:text-muted-foreground ${
            focused
              ? "border-solid border-foreground shadow-[inset_0_0_0_1px_var(--foreground)]"
              : "border-dashed border-input"
          }`}
        />
        <ul aria-label="추가한 태그" className="contents">
          {value.map((tag) => (
            <li
              key={tag}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-muted pr-1 pl-3 text-sm"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(value.filter((t) => t !== tag))}
                aria-label={`태그 ${tag} 삭제`}
                className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-surface focus-visible:focus-ring"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {!compact && (
        <p id={helpId} className="text-caption text-muted-foreground">
          Enter나 쉼표로 칩이 돼요 · 빈 칸에서 Backspace면 마지막 칩 삭제 · 최대
          10개, 한 개에 30자까지
        </p>
      )}
    </div>
  );
}

// 앞뒤 공백·연속 공백을 정리하고, 같은 이름(대소문자 무시)이 있으면 그대로 둔다
export function addTag(tags: string[], raw: string): string[] {
  const name = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!name) return tags;
  const key = name.toLowerCase();
  if (tags.some((t) => t.toLowerCase() === key)) return tags;
  return [...tags, name];
}
