"use client";

import type {
  AiOrganizeItemResponse,
  AiOrganizeSuggestionsResponse,
  CategoryChoiceDto,
} from "@keepio/api-client";
import { useEffect, useRef, useState } from "react";
import { BookmarkThumb, entrySubtitle, thumbProps } from "@/features/bookmarks";
import {
  CategoryPicker,
  useCategories,
  useCreateCategory,
} from "@/features/categories";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Modal } from "@/shared/ui/Modal";
import { useToast } from "@/shared/ui/Toast";
import { useAiOrganizeActions, useAiStatus } from "../model/useAiOrganize";

const MIN_UNCATEGORIZED = 2;
const CONSENT_KEY = "keepio.aiOrganize.noticeSeen";
// 무엇을 어디로 보내는지(ADR-029 1·2번). 회사나 보내는 값이 바뀌면 이 문장과 개인정보처리방침을 함께 고친다
const NOTICE =
  "링크 제목, 사이트 이름, 태그, 카테고리 이름을 AI 회사(Anthropic, 미국)에 보내 제안을 받아요. 메모와 이미지는 보내지 않아요.";

type Step =
  | { name: "notice" }
  | { name: "loading" }
  | { name: "error"; message: string }
  | { name: "list"; result: AiOrganizeSuggestionsResponse };

// LINK-04(FEAT-021). 홈 "정리할 링크" 머리의 버튼과 모달.
// 켜져 있고 미분류 2개 이상·카테고리 1개 이상일 때만 보인다(AC-01). 닫거나 화면을 떠나면 요청을 끊는다
export function AiOrganize({
  onChanged,
}: {
  // 적용·되돌리기로 실제로 바뀐 항목(부른 화면이 보던 항목을 새로 고른다, AC-14)
  onChanged?: (bookmarkIds: string[]) => void;
}) {
  const status = useAiStatus();
  const categories = useCategories();
  const actions = useAiOrganizeActions();
  const [step, setStep] = useState<Step | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const visible =
    status !== null &&
    (categories.data?.uncategorizedCount ?? 0) >= MIN_UNCATEGORIZED &&
    (categories.data?.items.length ?? 0) > 0;
  if (!visible && step === null) return null;

  // 효과가 아니라 누를 때 부른다. 다시 그려져도 요청이 늘지 않는다(횟수·요금)
  async function start() {
    const controller = new AbortController();
    request.current = controller;
    setStep({ name: "loading" });
    const r = await actions.suggest(controller.signal);
    if (controller.signal.aborted) return;
    setStep(
      r.ok
        ? { name: "list", result: r.value }
        : { name: "error", message: r.message },
    );
  }

  function close() {
    request.current?.abort();
    setStep(null);
  }

  const usedUp = status?.remainingToday === 0;
  return (
    <>
      <button
        type="button"
        disabled={usedUp}
        onClick={() =>
          noticeSeen() ? void start() : setStep({ name: "notice" })
        }
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ai/40 px-4 text-sm font-semibold text-ai hover:bg-ai/10 focus-visible:focus-ring disabled:border-border disabled:text-muted-foreground disabled:hover:bg-transparent"
      >
        <Sparkle />
        {usedUp
          ? "오늘은 다 썼어요 · 내일 다시 쓸 수 있어요"
          : "AI로 한 번에 정리"}
      </button>
      {step?.name === "notice" && (
        <Modal
          title="AI로 한 번에 정리"
          description="미분류 링크를 어느 카테고리에 넣으면 좋을지 제안해요. 적용하기 전에는 바뀌지 않아요."
          onClose={close}
          footer={
            <>
              <button
                type="button"
                onClick={close}
                className={BUTTON_SECONDARY}
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  rememberNotice();
                  void start();
                }}
                className={BUTTON_PRIMARY}
              >
                시작
              </button>
            </>
          }
        >
          <p className="rounded-2xl bg-muted p-4 text-sm leading-relaxed break-keep">
            {NOTICE}
          </p>
        </Modal>
      )}
      {step?.name === "loading" && (
        <Modal title="정리하는 중" onClose={close}>
          <div role="status" className="flex flex-col items-center gap-2 py-6">
            <span className="text-ai motion-safe:animate-pulse">
              <Sparkle size={28} />
            </span>
            <p className="text-sm font-semibold">
              미분류 링크를 살펴보는 중이에요
            </p>
            <p className="text-[13px] text-muted-foreground">
              보통 10초 안에 끝나요. 닫으면 그만둬요.
            </p>
          </div>
        </Modal>
      )}
      {step?.name === "error" && (
        <Modal
          title="AI로 한 번에 정리"
          onClose={close}
          footer={
            <>
              <button
                type="button"
                onClick={close}
                className={BUTTON_SECONDARY}
              >
                닫기
              </button>
              {!usedUp && (
                <button
                  type="button"
                  onClick={() => void start()}
                  className={BUTTON_PRIMARY}
                >
                  다시 시도
                </button>
              )}
            </>
          }
        >
          <p role="alert" className="text-sm text-destructive">
            {step.message}
          </p>
        </Modal>
      )}
      {step?.name === "list" && (
        <SuggestionList
          result={step.result}
          onClose={close}
          onChanged={onChanged}
        />
      )}
    </>
  );
}

function SuggestionList({
  result,
  onClose,
  onChanged,
}: {
  result: AiOrganizeSuggestionsResponse;
  onClose: () => void;
  onChanged?: (bookmarkIds: string[]) => void;
}) {
  const toast = useToast();
  const actions = useAiOrganizeActions();
  const categories = useCategories();
  const createCategory = useCreateCategory();
  const [removed, setRemoved] = useState<string[]>([]);
  // 사용자가 바꾼 것만. 없으면 서버 제안
  const [changed, setChanged] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = result.items.filter((i) => !removed.includes(i.bookmark.id));
  const choice = (i: AiOrganizeItemResponse) =>
    changed[i.bookmark.id] ?? i.categoryId;
  const choices: CategoryChoiceDto[] = rows.flatMap((i) => {
    const categoryId = choice(i);
    return categoryId ? [{ bookmarkId: i.bookmark.id, categoryId }] : [];
  });
  const aiCount = rows.filter((i) => i.source === "ai").length;

  async function apply() {
    if (busy || choices.length === 0) return;
    setBusy(true);
    setError(null);
    const r = await actions.apply(choices);
    if (!r.ok) {
      setBusy(false);
      setError(r.message);
      return;
    }
    const { applied } = r;
    const skipped = choices.length - applied.length;
    // 모달(<dialog>)이 맨 위 층이라 토스트보다 먼저 닫는다
    onClose();
    const ids = applied.map((x) => x.bookmarkId);
    onChanged?.(ids);
    if (applied.length === 0) {
      toast("그사이 모두 바뀌어 정리할 것이 없어요.", "warning");
      return;
    }
    toast(
      `${applied.length}개를 정리했어요.${skipped > 0 ? ` ${skipped}개는 그사이 바뀌어 건너뛰었어요.` : ""}`,
      "success",
      {
        label: "되돌리기",
        onAction: () =>
          void actions.undo(applied).then((message) => {
            if (message) return toast(message, "error");
            onChanged?.(ids);
            toast("되돌렸어요.");
          }),
      },
    );
  }

  return (
    <Modal
      wide
      title={aiCount > 0 ? `AI 제안 ${aiCount}개` : "카테고리 정리"}
      description="맞는지 훑어보고 적용하세요. 적용 전에는 바뀌지 않아요."
      onClose={() => {
        if (!busy) onClose();
      }}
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
            onClick={() => void apply()}
            disabled={busy || choices.length === 0}
            className={BUTTON_PRIMARY}
          >
            {busy ? "적용하는 중…" : `${choices.length}개 적용`}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <ul className="-mx-2 flex max-h-[50vh] flex-col divide-y divide-border-subtle overflow-y-auto px-2">
          {rows.map((item) => {
            const b = item.bookmark;
            const categoryId = choice(item);
            return (
              <li key={b.id} className="flex flex-col gap-2 py-3">
                <div className="flex items-center gap-3">
                  <BookmarkThumb {...thumbProps(b)} variant="mini" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {b.displayTitle}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {entrySubtitle(b)}
                      {b.titleSource === "site" &&
                        b.kind === "link" &&
                        " · 내용을 읽지 못했어요"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRemoved((list) => [...list, b.id])}
                    disabled={busy}
                    aria-label={`이번 정리에서 빼기: ${b.displayTitle}`}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:focus-ring"
                  >
                    ✕
                  </button>
                </div>
                <div
                  role="group"
                  aria-label={`카테고리: ${b.displayTitle}`}
                  className="flex flex-wrap items-center gap-2 pl-[72px]"
                >
                  <CategoryPicker
                    value={categoryId}
                    categories={categories.data?.items ?? []}
                    onSelect={(id) =>
                      setChanged((all) => ({ ...all, [b.id]: id }))
                    }
                    onCreate={createCategory}
                  />
                  <SourceLabel
                    source={
                      changed[b.id] && changed[b.id] !== item.categoryId
                        ? "mine"
                        : item.source
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
        {rows.length === 0 && (
          <p className="text-sm text-muted-foreground">정리할 것이 없어요.</p>
        )}
        <p className="text-xs leading-relaxed break-keep text-muted-foreground">
          {result.moreCount > 0 &&
            `${result.moreCount}개 더 있어요. 적용한 뒤 다시 정리할 수 있어요. `}
          안 고른 것은 미분류로 남아요. 오늘 {result.remainingToday}번 더 쓸 수
          있어요.
        </p>
        <p className="text-xs leading-relaxed break-keep text-muted-foreground">
          {NOTICE}
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

const SOURCE = {
  ai: { text: "AI 제안", className: "text-ai" },
  history: { text: "전에 넣은 곳", className: "text-muted-foreground" },
  none: { text: "직접 골라 주세요", className: "text-destructive" },
  mine: { text: "직접 고름", className: "text-muted-foreground" },
} as const;

function SourceLabel({ source }: { source: keyof typeof SOURCE }) {
  const { text, className } = SOURCE[source];
  return <span className={`text-xs font-semibold ${className}`}>{text}</span>;
}

function Sparkle({ size = 16 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
    </svg>
  );
}

// 안내를 본 기기에서는 바로 시작한다. 저장소를 못 쓰면 매번 안내한다
function noticeSeen(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberNotice() {
  try {
    window.localStorage.setItem(CONSENT_KEY, "1");
  } catch {
    // 저장하지 못해도 이번에는 시작한다
  }
}
