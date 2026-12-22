"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { Label } from "./Label";

// 켜고 끄는 스위치(Radix Switch, 2026-12-04 ADR-021). 글자를 눌러도 켜지고 꺼진다(라벨 htmlFor).
// 켜짐은 초록(--save-line), 꺼짐은 보조 글자색 바탕 + 흰 손잡이
export function Switch({
  id,
  label,
  checked,
  onCheckedChange,
  controls,
  spread = false,
}: {
  id: string;
  label: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  // 스위치가 보이고 숨기는 영역의 id
  controls?: string;
  // 글자는 왼쪽(본문 크기), 스위치는 오른쪽 끝(설정 줄, FEAT-018)
  spread?: boolean;
}) {
  return (
    <div
      className={`min-h-11 items-center gap-2.5 ${spread ? "flex flex-row-reverse justify-between" : "inline-flex self-start"}`}
    >
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-controls={controls}
        // 화면을 펼치고 접는 스위치라 폼 값이 아니다. 없는 폼 id를 줘서 바깥 <form>의 reset(저장 후 비우기)에 묶이지 않게 한다
        // (Radix는 폼 안이면 reset 때 처음 값으로 되돌린다)
        form={`${id}-not-a-form`}
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-muted-foreground transition-colors focus-visible:focus-ring data-[state=checked]:bg-save-line"
      >
        <SwitchPrimitive.Thumb className="block size-4 translate-x-0.5 rounded-full bg-surface shadow-[0_1px_2px_var(--shadow-soft)] transition-transform data-[state=checked]:translate-x-[18px]" />
      </SwitchPrimitive.Root>
      <Label
        htmlFor={id}
        className={`cursor-pointer ${spread ? "text-sm font-semibold" : "text-[13px] text-muted-foreground hover:text-foreground"}`}
      >
        {label}
      </Label>
    </div>
  );
}
