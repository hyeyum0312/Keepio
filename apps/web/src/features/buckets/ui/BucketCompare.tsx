"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import {
  BookmarkThumb,
  EntryLink,
  entrySubtitle,
  LinkEditModal,
  thumbProps,
  LinkIcon,
  ServerMessageError,
} from "@/features/bookmarks";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { FormError, Notice } from "@/shared/ui/FormParts";
import { useToast } from "@/shared/ui/Toast";
import { charCount } from "@/shared/lib/char-count";
import {
  type BucketItemResponse,
  useBucket,
  useBucketActions,
  useBucketItems,
} from "../model/useBuckets";
import { COMPARE_MAX, COMPARE_MIN } from "./BucketDetail";

const NOTE_MAX = 500;
// 입력이 멈추고 이만큼 지나면 메모를 저장한다(AC-21)
const AUTOSAVE_MS = 1000;

// BKT-03 버킷 안 비교(FEAT-016 AC-19~23). 고른 2~4개를 버킷 순서대로 열로 나란히 놓는다.
// 열: "버킷 N번째" · 이미지 · 제목 · 주소 · 카테고리·태그 · 이 버킷 메모(자동 저장). 요약 칸은 요약 기능 전까지 그리지 않는다.
// 고른 링크는 주소 ?ids=에 둔다(새로 고침·뒤로 가기). 열이 1개 이하가 되면 상세로 돌아간다
export function BucketCompare({
  id,
  initialIds,
}: {
  id: string;
  initialIds: string[];
}) {
  const router = useRouter();
  const toast = useToast();
  const bucket = useBucket(id);
  const items = useBucketItems(id, "manual");
  const actions = useBucketActions();
  const [chosen, setChosen] = useState<string[]>(() =>
    initialIds.slice(0, COMPARE_MAX),
  );
  const [picking, setPicking] = useState(false);
  const [slide, setSlide] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const all = items.data ?? [];
  const position = new Map(all.map((item, i) => [item.bookmark.id, i]));
  // 버킷에 없거나 휴지통인 링크는 무시하고, 버킷 순서대로 놓는다(AC-20·22)
  const columns = all.filter((item) => chosen.includes(item.bookmark.id));
  const opened = columns.find((item) => item.bookmark.id === openId)?.bookmark;
  const tooFew = items.isSuccess && columns.length < COMPARE_MIN;

  useEffect(() => {
    if (tooFew) router.replace(`/buckets/${id}`);
  }, [tooFew, id, router]);

  function setIds(next: string[]) {
    setChosen(next);
    const url = new URL(window.location.href);
    url.searchParams.set("ids", next.join(","));
    window.history.replaceState(window.history.state, "", url);
  }

  async function toTop(target: string) {
    const ids = all.map((item) => item.bookmark.id);
    const r = await actions.reorder(id, [
      target,
      ...ids.filter((x) => x !== target),
    ]);
    if (!r.ok) toast(r.message, "error");
  }

  async function remove(item: BucketItemResponse) {
    const target = item.bookmark.id;
    const before = all.map((x) => x.bookmark.id);
    const r = await actions.removeItems(id, [target]);
    if (!r.ok) {
      toast(r.message, "error");
      return;
    }
    const rest = chosen.filter((x) => x !== target);
    setIds(rest);
    toast("버킷에서 뺐어요", "success", {
      label: "되돌리기",
      onAction: () =>
        void (async () => {
          const added = await actions.add([id], [target]);
          if (!added.ok) return toast(added.message, "error");
          await actions.reorder(id, before);
          if (item.note) await actions.setNote(id, target, item.note);
          setIds([...rest, target]);
        })(),
    });
  }

  if (bucket.isError || items.isError) {
    const error = bucket.error ?? items.error;
    return (
      <FormError
        id="compare-error"
        message={
          error instanceof ServerMessageError
            ? error.message
            : NETWORK_ERROR_MESSAGE
        }
      />
    );
  }
  if (bucket.isPending || items.isPending || tooFew) {
    return <Notice>불러오는 중이에요…</Notice>;
  }
  const others = all.filter((item) => !chosen.includes(item.bookmark.id));

  return (
    <div className="flex flex-col gap-5">
      <div className="sticky top-0 z-20 -mx-6 flex items-center gap-3 border-b border-border-subtle bg-background px-6 py-3 md:-mx-10 md:px-10">
        <Link
          href={`/buckets/${id}`}
          className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full pr-2 text-sm text-foreground/85 hover:text-foreground focus-visible:focus-ring"
        >
          <LinkIcon name="back" size={18} />
          <span className="truncate">{bucket.data.title}</span>
        </Link>
        <h1 className="shrink-0 text-lg font-bold">
          비교{" "}
          <span className="text-[15px] font-medium text-muted-foreground">
            {columns.length}개
          </span>
        </h1>
        <span className="flex-1" />
        <span className="hidden text-[13px] text-muted-foreground md:inline">
          메모는 바로 저장돼요
        </span>
        <Link
          href={`/buckets/${id}`}
          className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring"
        >
          완료
        </Link>
      </div>

      {/* 모바일: 한 열씩 옆으로 넘긴다. 위에 지금 보는 열 */}
      <p
        className="text-[13px] text-muted-foreground md:hidden"
        aria-live="polite"
      >
        {slide + 1}/{columns.length} · 옆으로 넘겨 비교해요
      </p>
      <div
        onScroll={(e) => {
          const el = e.currentTarget;
          setSlide(Math.round(el.scrollLeft / (el.clientWidth * 0.88)));
        }}
        className="-mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-2 md:mx-0 md:grid md:snap-none md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0"
      >
        {columns.map((item) => (
          <CompareColumn
            key={item.bookmark.id}
            item={item}
            onOpen={() => setOpenId(item.bookmark.id)}
            order={(position.get(item.bookmark.id) ?? 0) + 1}
            onClose={() => setIds(chosen.filter((x) => x !== item.bookmark.id))}
            onTop={() => void toTop(item.bookmark.id)}
            onRemove={() => void remove(item)}
            onSaveNote={async (note) => {
              const r = await actions.setNote(id, item.bookmark.id, note);
              return r.ok ? null : r.message;
            }}
          />
        ))}
        {columns.length < COMPARE_MAX && others.length > 0 && (
          <div className="relative w-[88%] shrink-0 snap-start md:w-auto">
            {picking ? (
              <div className="flex h-full flex-col gap-2 rounded-[20px] border border-border-subtle bg-surface p-3">
                <p className="px-1 text-sm font-bold">이 버킷에서 고르기</p>
                <ul className="flex max-h-[480px] flex-col overflow-y-auto">
                  {others.map((item) => (
                    <li key={item.bookmark.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setIds([...chosen, item.bookmark.id]);
                          setPicking(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-muted focus-visible:focus-ring"
                      >
                        <BookmarkThumb
                          {...thumbProps(item.bookmark)}
                          variant="mini"
                        />
                        <span className="min-w-0 truncate text-sm font-semibold">
                          {item.bookmark.displayTitle}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setPicking(false)}
                  className="min-h-10 rounded-full bg-muted text-sm font-medium focus-visible:focus-ring"
                >
                  닫기
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPicking(true)}
                className="flex size-full min-h-96 flex-col items-center justify-center gap-2 rounded-[20px] border-[1.5px] border-dashed border-border text-[15px] font-semibold focus-visible:focus-ring"
              >
                <LinkIcon name="plus" size={22} />
                하나 더 고르기
                <span className="text-[13px] font-medium text-muted-foreground">
                  이 버킷에서 · 최대 {COMPARE_MAX}개
                </span>
              </button>
            )}
          </div>
        )}
      </div>
      {opened && (
        <LinkEditModal
          key={opened.id}
          bookmark={opened}
          sharedNotice
          onClose={(saved) => {
            setOpenId(null);
            if (saved) void actions.invalidate({ links: true });
          }}
        />
      )}
    </div>
  );
}

function CompareColumn({
  item,
  order,
  onClose,
  onOpen,
  onTop,
  onRemove,
  onSaveNote,
}: {
  item: BucketItemResponse;
  order: number;
  onClose: () => void;
  // 메모·이미지의 [열기](FEAT-014 AC-07)
  onOpen: () => void;
  onTop: () => void;
  onRemove: () => void;
  onSaveNote: (note: string) => Promise<string | null>;
}) {
  const b = item.bookmark;
  return (
    <article
      aria-label={b.displayTitle}
      className="flex w-[88%] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] bg-surface shadow-[0_1px_2px_var(--shadow-soft),0_6px_18px_var(--shadow-soft)] md:w-auto"
    >
      <div className="flex items-center justify-between py-2 pr-2 pl-4">
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold">
          버킷 {order}번째
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={`비교에서 닫기: ${b.displayTitle}`}
          className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:focus-ring"
        >
          <LinkIcon name="close" size={16} />
        </button>
      </div>
      <div className="mx-3 overflow-hidden rounded-[14px]">
        <BookmarkThumb {...thumbProps(b)} variant="card" />
      </div>
      <div className="flex flex-1 flex-col gap-3.5 px-4 pt-4">
        <div>
          <p className="line-clamp-2 min-h-12 text-[17px] leading-snug font-bold">
            {b.displayTitle}
          </p>
          <p className="mt-1 truncate text-[13px] text-muted-foreground">
            {entrySubtitle(b)}
          </p>
        </div>
        <ul aria-label="분류" className="flex min-h-7 flex-wrap gap-1.5">
          {b.category && (
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-1 text-caption font-medium">
              <LinkIcon name="folder" size={13} />
              {b.category.name}
            </li>
          )}
          {b.tags.map((t) => (
            <li key={t.id} className="py-1 text-caption text-foreground/80">
              #{t.name}
            </li>
          ))}
        </ul>
        {/* 메모 항목은 본문 앞부분을 함께 견준다(BKT-03, FEAT-014) */}
        {b.bodyPreview && (
          <p className="line-clamp-10 rounded-xl bg-memo-paper p-3 text-[13px] leading-5 break-words whitespace-pre-wrap">
            {b.bodyPreview}
          </p>
        )}
        <CompareNote
          key={b.id}
          title={b.displayTitle}
          initial={item.note ?? ""}
          onSave={onSaveNote}
        />
      </div>
      <div className="mt-4 flex gap-1.5 border-t border-border-subtle p-4">
        <EntryLink
          bookmark={b}
          onOpen={onOpen}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-xl bg-muted text-[13px] font-semibold focus-visible:focus-ring"
        >
          열기 {b.url !== null && <LinkIcon name="external" size={14} />}
        </EntryLink>
        <button
          type="button"
          onClick={onTop}
          disabled={order === 1}
          className="min-h-10 flex-1 rounded-xl bg-muted text-[13px] font-semibold focus-visible:focus-ring disabled:opacity-40"
        >
          맨 위로
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="min-h-10 flex-1 rounded-xl bg-muted text-[13px] font-semibold text-destructive focus-visible:focus-ring"
        >
          빼기
        </button>
      </div>
    </article>
  );
}

// AC-21. 입력을 멈추고 1초 뒤 저장. 저장 중·실패를 칸 아래에 보인다. 열을 떠날 때 타이머를 지운다
function CompareNote({
  title,
  initial,
  onSave,
}: {
  title: string;
  initial: string;
  onSave: (note: string) => Promise<string | null>;
}) {
  const fieldId = useId();
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const count = charCount(value.trim());

  useEffect(() => {
    if (value.trim() === saved.trim() || count > NOTE_MAX) return;
    const timer = setTimeout(async () => {
      setStatus("saving");
      const message = await onSave(value);
      if (message) {
        setStatus("error");
        setError(message);
      } else {
        setStatus("idle");
        setError(null);
        setSaved(value);
      }
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [value, saved, count, onSave]);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={fieldId}
        className="text-xs font-bold text-muted-foreground"
      >
        이 버킷 메모
      </label>
      <textarea
        id={fieldId}
        value={value}
        rows={4}
        onChange={(e) => setValue(e.target.value)}
        placeholder="고른 이유, 다른 것과 다른 점을 적어 두세요"
        aria-label={`이 버킷 메모: ${title}`}
        className="w-full resize-none kp-field py-2.5 text-sm leading-relaxed"
      />
      <p
        role="status"
        className={`text-xs ${status === "error" || count > NOTE_MAX ? "text-destructive" : "text-muted-foreground"}`}
      >
        {status === "saving"
          ? "저장 중…"
          : status === "error"
            ? error
            : `${count}/${NOTE_MAX}`}
      </p>
      {status === "error" && (
        <button
          type="button"
          onClick={() => setSaved("\u0000")}
          className="self-start text-xs font-semibold underline-offset-2 hover:underline focus-visible:focus-ring"
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
