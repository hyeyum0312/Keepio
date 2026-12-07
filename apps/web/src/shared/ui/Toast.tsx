"use client";

import * as RadixToast from "@radix-ui/react-toast";
import { createContext, useCallback, useContext, useState } from "react";

// 공용 토스트(2026-12-04 사용자 요청, Radix Toast — ADR-021과 같은 Radix 부품).
// 화면 아래 가운데에 3초 보였다 사라진다. 아래로 밀어 닫을 수 있고, 키보드는 F8로 토스트 영역으로 간다.
// 실패 문구는 서버 message 그대로(ADR-009). 성공은 polite, 실패는 assertive로 읽힌다.
// Provider 밖(단위 테스트 등)에서는 아무것도 하지 않는다

// warning: 실패는 아니지만 알아 둘 것(예: 이미 저장한 링크, 노란 경고 아이콘)
export type ToastTone = "success" | "warning" | "error";
// 토스트 안 버튼 하나(FEAT-016 "되돌리기"·"버킷 보기"). 누르면 토스트가 닫힌다
export type ToastAction = { label: string; onAction: () => void };
type ShowToast = (
  message: string,
  tone?: ToastTone,
  action?: ToastAction,
) => void;
type ToastItem = {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
};

const ToastContext = createContext<ShowToast>(() => {});

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

const TOAST_DURATION_MS = 3000;
// 버튼이 있는 토스트는 누를 시간을 더 준다(FEAT-016 AC-09 되돌리기 5초)
const ACTION_TOAST_DURATION_MS = 5000;
// 닫히는 효과(.kp-toast[data-state=closed])가 끝난 뒤 목록에서 뺀다
const EXIT_MS = 200;
// 한꺼번에 쌓이는 수
const MAX_TOASTS = 3;

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const show = useCallback<ShowToast>((message, tone = "success", action) => {
    const id = nextId++;
    setItems((prev) => [
      ...prev.slice(-(MAX_TOASTS - 1)),
      { id, message, tone, action },
    ]);
  }, []);

  function remove(id: number) {
    window.setTimeout(
      () => setItems((prev) => prev.filter((t) => t.id !== id)),
      EXIT_MS,
    );
  }

  return (
    <ToastContext.Provider value={show}>
      <RadixToast.Provider
        duration={TOAST_DURATION_MS}
        swipeDirection="down"
        label="알림"
      >
        {children}
        {items.map((t) => (
          <RadixToast.Root
            key={t.id}
            type={t.tone === "error" ? "foreground" : "background"}
            duration={t.action ? ACTION_TOAST_DURATION_MS : undefined}
            onOpenChange={(open) => {
              if (!open) remove(t.id);
            }}
            className="kp-toast pointer-events-auto flex w-max max-w-full items-center gap-2 rounded-2xl bg-toast px-4 py-3 text-sm font-medium text-toast-foreground shadow-[0_8px_24px_var(--shadow-soft)]"
          >
            <ToastIcon tone={t.tone} />
            <RadixToast.Description className="break-keep">
              {t.message}
            </RadixToast.Description>
            {t.action && (
              <RadixToast.Action
                altText={t.action.label}
                onClick={t.action.onAction}
                className="ml-1 inline-flex min-h-9 shrink-0 items-center rounded-full bg-toast-foreground/15 px-3 text-sm font-bold focus-visible:focus-ring"
              >
                {t.action.label}
              </RadixToast.Action>
            )}
          </RadixToast.Root>
        ))}
        <RadixToast.Viewport
          label="알림 ({hotkey})"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] m-0 flex list-none flex-col items-center gap-2 p-4 pb-24 outline-none md:pb-8"
        />
      </RadixToast.Provider>
    </ToastContext.Provider>
  );
}

function ToastIcon({ tone }: { tone: ToastTone }) {
  return (
    <svg
      aria-hidden="true"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${
        tone === "error"
          ? "text-toast-error"
          : tone === "warning"
            ? "text-toast-warning"
            : "text-toast-success"
      }`}
    >
      {tone === "error" ? (
        <path d="M12 7v6M12 17h.01M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0" />
      ) : tone === "warning" ? (
        <path d="M12 9v4M12 17h.01M10.3 4.2L2.7 17.5A2 2 0 0 0 4.4 20.5h15.2a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      ) : (
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      )}
    </svg>
  );
}
