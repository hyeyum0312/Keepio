"use client";

import {
  type BookmarkResponse,
  getBookmarksControllerGetQueryKey,
  useBookmarksControllerGet,
  useBookmarksControllerUpdate,
  useBookmarksControllerUploadThumbnail,
  type UpdateBookmarkDto,
} from "@keepio/api-client";
import { useEffect, useId, useRef, useState } from "react";
import {
  CategoryPicker,
  useCategories,
  useCreateCategory,
  useSetCategoryPinned,
} from "@/features/categories";
import { submit } from "@/shared/lib/server-message";
import { useScrollLock } from "@/shared/lib/useScrollLock";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { thumbnailSources } from "@/shared/lib/thumbnail-sources";
import { entrySubtitle, KIND_LABEL } from "../lib/entry-kind";
import { BookmarkThumb, thumbProps } from "./BookmarkThumb";
import { addTag, TagInput } from "./TagInput";
import { LinkIcon } from "./LinkIcons";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const MAX_TITLE = 500;
const MAX_MEMO = 20_000;

type Snapshot = { title: string; categoryId: string | null; tags: string[] };

// LINK-03 링크 수정 모달(screens/LINK-03, FEAT-011 2026-12-01 후속).
// 썸네일·제목·카테고리·태그를 한곳에서 고치고, 네 항목 모두 [저장] 때 한 번에 반영한다([취소]는 전부 되돌림).
// 제목·카테고리·태그는 PATCH 한 번(서버가 한 트랜잭션), 이미지는 그 뒤 업로드. 바뀐 게 없으면 요청 없이 닫는다.
// 바뀐 게 있으면 바깥 누름은 무시하고 Esc·✕·[취소]는 "변경 내용을 버릴까요?"를 묻는다. 저장 중에는 닫지 않는다.
// 형식·크기 오류 문구는 서버가 정한다(ADR-009).
// FEAT-014 AC-08: 메모는 이미지 줄 대신 본문 칸(제목 → 본문 → 카테고리 → 태그), 이미지는 [원본 열기] 대신 [크게 보기]
export function LinkEditModal({
  bookmark: b,
  onClose,
  sharedNotice = false,
}: {
  bookmark: BookmarkResponse;
  // saved: 서버에 무엇이든 반영했는지(목록을 다시 받을지)
  onClose: (saved: boolean) => void;
  // 버킷 안에서 열었을 때(ADR-018 6번, FEAT-016 AC-16): 원본이 바뀐다는 안내
  sharedNotice?: boolean;
}) {
  // 열려 있는 동안 뒤 화면 스크롤을 막는다(2026-12-04)
  useScrollLock();
  const id = useId();
  const update = useBookmarksControllerUpdate();
  const upload = useBookmarksControllerUploadThumbnail();
  const categories = useCategories();
  const createCategory = useCreateCategory();
  const setPinned = useSetCategoryPinned();

  const memo = b.kind === "memo";
  // 목록에는 본문 앞부분만 있어 전체를 따로 받는다. 고치는 동안 바뀌지 않게 다시 받지 않고, 닫으면 버린다
  const detail = useBookmarksControllerGet(b.id, {
    query: {
      queryKey: getBookmarksControllerGetQueryKey(b.id),
      enabled: memo,
      gcTime: 0,
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  });
  const loadedBody =
    detail.data?.status === 200 ? (detail.data.data.body ?? "") : null;
  const bodyFailed =
    detail.isError || (detail.data !== undefined && detail.data.status !== 200);
  // null: 아직 고치지 않음
  const [bodyDraft, setBodyDraft] = useState<string | null>(null);
  const body = bodyDraft ?? loadedBody ?? "";
  const bodyChanged =
    bodyDraft !== null &&
    loadedBody !== null &&
    bodyDraft.trim() !== loadedBody.trim();
  const bodyError = !bodyChanged
    ? null
    : !body.trim()
      ? "저장할 내용을 입력해 주세요."
      : body.trim().length > MAX_MEMO
        ? "메모는 20,000자까지 저장할 수 있어요."
        : null;

  // 사이트 이름으로 보이던 링크는 빈 칸으로 시작한다(FEAT-011 AC-04)
  const [base, setBase] = useState<Snapshot>(() => ({
    title:
      b.titleSource === "site" || b.titleSource === "body"
        ? ""
        : b.displayTitle,
    categoryId: b.categoryId,
    tags: b.tags.map((t) => t.name),
  }));
  const [title, setTitle] = useState(base.title);
  const [categoryId, setCategoryId] = useState(base.categoryId);
  const [tags, setTags] = useState(base.tags);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedSome, setSavedSome] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const titleBox = useRef<HTMLInputElement>(null);
  const bodyBox = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const keepEditing = useRef<HTMLButtonElement>(null);

  const finalTags = draft.trim() ? addTag(tags, draft) : tags;
  const changes: UpdateBookmarkDto = {};
  if (title.trim() !== base.title.trim()) {
    changes.title = title.trim() ? title : null;
  }
  if (categoryId !== base.categoryId) changes.categoryId = categoryId;
  if (bodyChanged) changes.body = body;
  if (!sameList(finalTags, base.tags)) changes.tags = finalTags;
  const dirty = Object.keys(changes).length > 0 || file !== null;
  const titleTooLong = title.trim().length > MAX_TITLE;
  const blocked = titleTooLong || bodyError !== null;

  // 링크는 원본 페이지, 이미지는 올린 그림
  const openUrl = b.url ?? thumbnailSources(b.thumbnail)[0];

  // 미리보기 주소는 바꾸거나 닫을 때 돌려준다
  const previewUrl = useRef<string | null>(null);
  function choosePreview(next: File | null) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = next ? URL.createObjectURL(next) : null;
    setFile(next);
    setPreview(previewUrl.current);
  }
  useEffect(
    () => () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    },
    [],
  );

  // PC는 제목 칸(메모는 본문)에서 시작한다. 모바일은 키보드가 시트를 가리지 않게 포커스를 두지 않는다
  useEffect(() => {
    const mobile = window.matchMedia?.("(max-width: 767px)").matches;
    if (mobile) dialog.current?.focus();
    else (bodyBox.current ?? titleBox.current)?.focus();
  }, []);

  useEffect(() => {
    if (confirming) keepEditing.current?.focus();
  }, [confirming]);

  function requestClose() {
    if (saving) return;
    if (dirty) setConfirming(true);
    else onClose(savedSome);
  }

  async function save() {
    if (saving || blocked) return;
    if (!dirty) {
      onClose(savedSome);
      return;
    }
    setSaving(true);
    setError(null);
    setImageError(null);
    let patched = savedSome;
    if (Object.keys(changes).length > 0) {
      const r = await submit(
        () => update.mutateAsync({ id: b.id, data: changes }),
        (res) => res.status === 200,
      );
      if (!r.ok) {
        setSaving(false);
        setError(r.message);
        return;
      }
      patched = true;
      // 이미지가 실패해도 여기까지는 저장됐다. 다시 [저장]하면 이미지만 보낸다
      setBase({ title, categoryId, tags: finalTags });
      setTags(finalTags);
      setDraft("");
      setSavedSome(true);
    }
    if (file) {
      const r = await submit(
        () => upload.mutateAsync({ id: b.id, data: { file } }),
        (res) => res.status === 200,
      );
      if (!r.ok) {
        setSaving(false);
        setImageError(r.message);
        return;
      }
      patched = true;
    }
    setSaving(false);
    onClose(patched);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // 안쪽(카테고리 고르기·태그 입력 등)이 이미 처리한 Esc는 넘긴다
    if (e.key === "Escape" && !e.defaultPrevented) {
      e.preventDefault();
      if (confirming) setConfirming(false);
      else requestClose();
      return;
    }
    if (e.key === "Tab") trapTab(e, dialog.current);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 md:items-center md:p-6"
      // 바깥(어두운 면)을 누르면 닫는다. 바뀐 게 있으면 무시한다
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !dirty && !saving) {
          onClose(savedSome);
        }
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={`${KIND_LABEL[b.kind]} 수정`}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[20px] bg-surface shadow-[0_12px_40px_var(--shadow-soft)] outline-none md:max-w-[560px] md:rounded-[20px]"
      >
        <button
          type="button"
          onClick={requestClose}
          disabled={saving}
          aria-label="닫기"
          className="absolute top-3 right-3 z-10 inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div className="flex flex-col gap-6 overflow-y-auto p-4 pt-6 md:p-6">
          {/* 이미지 줄: 썸네일 · (주소 / [이미지 바꾸기] [원본 열기]) */}
          {b.kind !== "memo" && (
            <div className="flex flex-col gap-2">
              <div className="flex gap-3 md:gap-4">
                {preview ? (
                  <div className="relative h-18 w-30 shrink-0 overflow-hidden rounded-xl bg-muted md:h-24 md:w-40">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안 미리보기(blob 주소) */}
                    <img
                      src={preview}
                      alt="새로 고른 이미지 미리보기"
                      className="size-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                      새 이미지
                    </span>
                  </div>
                ) : (
                  <BookmarkThumb {...thumbProps(b)} />
                )}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 pr-10 md:py-0.5">
                  <p className="truncate text-[13px] text-muted-foreground">
                    {b.url ?? entrySubtitle(b)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {preview ? (
                      <button
                        type="button"
                        onClick={() => {
                          choosePreview(null);
                          setImageError(null);
                        }}
                        disabled={saving}
                        className={SMALL_BUTTON}
                      >
                        되돌리기
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        disabled={saving}
                        className={SMALL_BUTTON}
                      >
                        {hasImage(b) ? "이미지 바꾸기" : "캡처 올리기"}
                      </button>
                    )}
                    {openUrl && (
                      <a
                        href={openUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={SMALL_BUTTON}
                      >
                        {b.url ? "원본 열기" : "크게 보기"}
                      </a>
                    )}
                  </div>
                </div>
              </div>
              {imageError && (
                <p role="alert" className="text-caption text-destructive">
                  {imageError}
                </p>
              )}
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPT}
                hidden
                aria-label="썸네일 이미지 파일"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  e.target.value = "";
                  if (picked) {
                    setImageError(null);
                    choosePreview(picked);
                  }
                }}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label
              htmlFor={`${id}-title`}
              className="text-[13px] font-semibold"
            >
              제목
            </label>
            <input
              ref={titleBox}
              id={`${id}-title`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                // 제목 칸에서 Enter면 저장(한글 조합 중 Enter는 글자 확정)
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void save();
                }
              }}
              aria-invalid={titleTooLong || undefined}
              aria-describedby={`${id}-count`}
              placeholder={TITLE_PLACEHOLDER[b.kind]}
              className={`h-11 w-full kp-field text-sm ${
                titleTooLong
                  ? "border-destructive shadow-[inset_0_-1px_0_var(--destructive)]"
                  : ""
              }`}
            />
            <p
              id={`${id}-count`}
              className={`self-end text-caption ${
                titleTooLong ? "text-destructive" : "text-muted-foreground"
              }`}
            >
              {title.trim().length}/{MAX_TITLE}
            </p>
          </div>

          {memo && (
            <div className="flex flex-col gap-2">
              <label
                htmlFor={`${id}-body`}
                className="text-[13px] font-semibold"
              >
                본문
              </label>
              <textarea
                ref={bodyBox}
                id={`${id}-body`}
                value={body}
                readOnly={loadedBody === null}
                aria-busy={detail.isPending || undefined}
                onChange={(e) => setBodyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    void save();
                  }
                }}
                placeholder={detail.isPending ? "불러오는 중이에요…" : ""}
                aria-invalid={bodyError !== null || undefined}
                aria-describedby={`${id}-body-help`}
                className={`h-60 w-full resize-y rounded-xl border bg-surface p-3 text-base leading-6 break-words text-foreground focus-visible:focus-ring md:text-sm ${
                  bodyError ? "border-destructive" : "border-border"
                }`}
              />
              <p
                id={`${id}-body-help`}
                role={bodyError || bodyFailed ? "alert" : undefined}
                className={`text-caption ${
                  bodyError || bodyFailed
                    ? "text-destructive"
                    : "self-end text-muted-foreground"
                }`}
              >
                {bodyFailed
                  ? NETWORK_ERROR_MESSAGE
                  : (bodyError ??
                    `${body.trim().length.toLocaleString("ko")}/20,000`)}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold" id={`${id}-cat`}>
              카테고리
            </span>
            <div aria-labelledby={`${id}-cat`} role="group">
              <CategoryPicker
                value={categoryId}
                categories={categories.data?.items ?? []}
                onSelect={setCategoryId}
                onCreate={createCategory}
                onPin={(cid, pinned) => void setPinned(cid, pinned)}
              />
            </div>
            <p className="text-caption text-muted-foreground">
              {KIND_LABEL[b.kind]}당 하나만 고를 수 있어요
            </p>
          </div>

          <TagInput
            value={tags}
            onChange={setTags}
            draft={draft}
            onDraftChange={setDraft}
            compact
          />

          {sharedNotice && (
            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <LinkIcon name="info" size={16} />내 링크와 다른 버킷, 공유
              페이지에도 함께 바뀌어요
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border-subtle px-4 py-3 md:px-6 md:py-4">
          <button
            type="button"
            onClick={requestClose}
            disabled={saving}
            className="h-11 flex-1 rounded-xl border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:focus-ring disabled:opacity-50 md:flex-none"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || blocked}
            className="h-11 flex-1 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring disabled:bg-muted disabled:text-muted-foreground md:flex-none"
          >
            {saving ? "저장 중…" : "저장"}
          </button>
        </div>

        {confirming && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface/70 p-6">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={`${id}-confirm`}
              aria-describedby={`${id}-confirm-desc`}
              className="flex w-full max-w-80 flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-4 shadow-[0_8px_24px_var(--shadow-soft)]"
            >
              <p id={`${id}-confirm`} className="text-sm font-semibold">
                변경 내용을 버릴까요?
              </p>
              <p
                id={`${id}-confirm-desc`}
                className="text-caption text-muted-foreground"
              >
                저장하지 않은 수정이 사라져요.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  ref={keepEditing}
                  type="button"
                  onClick={() => setConfirming(false)}
                  className={SMALL_BUTTON}
                >
                  계속 수정
                </button>
                <button
                  type="button"
                  onClick={() => onClose(savedSome)}
                  className="inline-flex h-9 items-center rounded-xl bg-primary px-3 text-[13px] font-bold text-primary-foreground focus-visible:focus-ring"
                >
                  버리기
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const TITLE_PLACEHOLDER = {
  link: "비우면 페이지 제목으로 돌아가요",
  memo: "비우면 첫 줄을 제목으로 써요",
  image: "비우면 ‘이미지’로 보여요",
} as const;

const SMALL_BUTTON =
  "inline-flex h-9 items-center rounded-xl border border-border bg-surface px-3 text-[13px] font-medium hover:bg-muted focus-visible:focus-ring disabled:opacity-50";

function sameList(a: string[], b: string[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function hasImage(b: BookmarkResponse) {
  return b.thumbnail.status === "ready" || !!b.thumbnail.sourceUrl;
}

// 모달 안에서만 Tab이 돈다(aria-modal)
function trapTab(e: React.KeyboardEvent, root: HTMLElement | null) {
  if (!root) return;
  const items = Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => !el.hasAttribute("hidden") && el.offsetParent !== null);
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  const activeEl = document.activeElement;
  if (e.shiftKey && (activeEl === first || activeEl === root)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && activeEl === last) {
    e.preventDefault();
    first.focus();
  }
}
