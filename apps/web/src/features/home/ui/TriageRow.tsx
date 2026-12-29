"use client";

import * as Popover from "@radix-ui/react-popover";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { EntryLink } from "@/features/bookmarks";
import { FaviconTile } from "@/shared/ui/FaviconTile";
import {
  CategoryPicker,
  type CreateCategoryResult,
} from "@/features/categories";
import { HomeIcon } from "./HomeIcons";

// FEAT-010: 서버가 주는 표시 제목(넣은 제목 → 페이지 제목 → 도메인)과 썸네일 주소가 있으면 쓴다
export type TriageLink = {
  id: string;
  // 메모·이미지는 null(FEAT-014)
  url: string | null;
  // 메모 본문 앞부분. 썸네일 자리에 보인다
  memo?: string | null;
  title?: string | null;
  displayTitle?: string;
  // 이미지로 바로 쓸 수 있는 주소(서명 포함). 없으면 회색 면 + 파비콘
  thumbnailUrl?: string | null;
  // 보관 파일을 못 쓸 때 불러 볼 링크 페이지의 원본 이미지(FEAT-010 AC-11)
  thumbnailFallbackUrl?: string | null;
  // 주소 대신 보여 줄 보조 문구(예시 카드의 안내)
  meta?: string;
  // FEAT-010 AC-15. 썸네일이 없을 때 회색 면 가운데에 올릴 사이트 아이콘
  faviconUrl?: string | null;
  // FEAT-008. 이미 정한 카테고리(null이면 미분류). 고르기에 이 값이 골라진 채로 보인다(D-19)
  categoryId?: string | null;
  // FEAT-010. 태그 칩(내 링크와 같은 모양). 홈은 카테고리 고르기가 따로 있어 태그만 보여 준다
  tags?: { id: string; name: string }[];
};
// 고르기 부품이 쓰는 모양(서버가 준 순서·링크 수·고정을 그대로 넘긴다)
export type TriageCategory = {
  id: string;
  name: string;
  bookmarkCount: number;
  pinned: boolean;
};

function origin(url: string | null) {
  return URL.parse(url ?? "")?.origin ?? url ?? "";
}

// 최근 추가한 링크 한 줄(2026-11-21 시안, 옛 "정리할 링크"): 썸네일 · 제목·주소 · [카테고리 선택] [저장] [건너뛰기].
// 카테고리가 하나도 없으면 [+ 카테고리 만들기] [저장] [건너뛰기]. 이미 카테고리를 정한 링크는 그 카테고리가 골라진 채로 보인다(D-19).
// 썸네일이 없거나 불러오지 못하면 회색 면에 파비콘만 올린다(2026-12-01, 대체 그림 제거).
// FEAT-008 AC-13: 카테고리가 하나라도 있으면 고르기 부품(검색 + 목록 + 맨 아래 만들기)을 쓴다.
// 카테고리가 0개면 고를 것이 없으므로 줄에서 바로 [카테고리 만들기] → 입력칸으로 만든다(Enter·[저장]).
// onCreate가 없으면(카테고리 서버 전) 만들기·저장은 "준비 중"으로 둔다
const NAME_INVALID_MESSAGE = "카테고리 이름은 1~20자로 입력해 주세요.";
const MAX_CATEGORY_LENGTH = 20;

export function TriageRow({
  link,
  categories = [],
  createCategory = false,
  onSave,
  onCreate,
  onPin,
  onSkip,
  onOpen,
  onRename,
  mode = "sort",
  onChangeCategory,
  categoriesStatus = "success",
  onRetryCategories,
}: {
  link: TriageLink;
  categories?: TriageCategory[];
  createCategory?: boolean;
  // 고른 카테고리를 이 링크에 적용한다. 성공하면 null(부모가 다음 링크로 넘긴다), 실패하면 보여 줄 서버 문구
  onSave?: (categoryId: string) => Promise<string | null>;
  // 이름으로 카테고리를 만들고 이 링크에 적용한다. 성공하면 그 카테고리가 골라진 채로 남고,
  // 실패하면 서버 문구를 입력칸 아래에 보여 준다
  onCreate?: (name: string) => Promise<CreateCategoryResult>;
  // 고르기 목록에서 바로 고정·해제(FEAT-008 AC-15)
  onPin?: (categoryId: string, pinned: boolean) => void;
  onSkip: () => void;
  // 메모·이미지 제목을 누르면 수정 모달
  onOpen?: () => void;
  // ⋯ → 제목 수정(2026-12-04, 우선 제목만). 없으면 ⋯를 그리지 않는다(예시 화면)
  onRename?: (
    title: string,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  // sort: 정리할 링크(카테고리 고르기·저장·건너뛰기). recent: 다 정리한 뒤 "최근 추가한 링크"(2026-12-04, FEAT-009 AC-18) —
  // 카테고리는 읽기 전용 칩, 바꾸기는 ⋯ → 카테고리 변경, 아래 버튼은 [다음]만
  mode?: "sort" | "recent";
  // recent에서 카테고리를 바꾼다(다음 링크로 넘기지 않는다). 성공하면 null, 실패하면 서버 문구(칩은 이전 값으로 돌아간다)
  onChangeCategory?: (categoryId: string) => Promise<string | null>;
  // 카테고리 목록 조회 상태. 불러오는 중·실패를 "카테고리가 하나도 없음"과 구분해 보여 준다
  categoriesStatus?: "pending" | "error" | "success";
  onRetryCategories?: () => void;
}) {
  const [broken, setBroken] = useState<string[]>([]);
  // 고르기 전에는 비어 있다(자동으로 첫 카테고리를 고르지 않는다). 이미 정한 링크는 그 값으로 시작
  const [categoryId, setCategoryId] = useState<string | null>(
    link.categoryId ?? null,
  );
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // 카테고리 적용(저장·변경) 요청 중·실패 문구. 요청 중에는 저장·건너뛰기·다음을 막아 결과를 보기 전에 넘어가지 않는다
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const nameBox = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renameSaving, setRenameSaving] = useState(false);
  const titleBox = useRef<HTMLInputElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const [changing, setChanging] = useState(false);
  // 바꾸기 창에서 새로 만든 카테고리는 만들 때 이미 적용됐다. 이어지는 고르기에서 같은 요청을 다시 보내지 않는다
  const appliedOnCreate = useRef<string | null>(null);
  // ⋯ 메뉴가 다 닫힌 뒤에 고르기 창을 연다. 메뉴가 포커스를 ⋯로 돌려주면 새 창이 "바깥으로 포커스가 나갔다"며 바로 닫힌다
  const changeAfterMenu = useRef(false);
  const recent = mode === "recent";
  const categoriesReady = categoriesStatus === "success";
  const applyErrorId = `triage-apply-err-${link.id}`;
  const currentCategory = categories.find((c) => c.id === categoryId) ?? null;
  const canChange = recent && !!onChangeCategory && categories.length > 0;
  const trimmed = name.trim();
  const tooLong = trimmed.length > MAX_CATEGORY_LENGTH;
  const canCreate = trimmed.length > 0 && !tooLong && !saving;
  useEffect(() => {
    if (creating) nameBox.current?.focus();
  }, [creating]);

  function startCreating() {
    setCreating(true);
    setName("");
    setError(null);
  }

  async function submitName() {
    if (!onCreate || !canCreate) return;
    setSaving(true);
    const result = await onCreate(trimmed);
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      nameBox.current?.focus();
      return;
    }
    // 만든 카테고리를 고르기에 골라진 채로 둔다(목록을 다시 받으면 고르기 부품이 그 이름을 보여 준다)
    setCategoryId(result.categoryId);
    setCreating(false);
    setName("");
  }

  // 저장: 성공하면 부모가 다음 링크로 넘기며 이 줄을 내린다(key). 실패하면 이 링크에 남아 문구를 보여 준다
  async function save() {
    if (!categoryId || !onSave || applying) return;
    setApplying(true);
    setApplyError(null);
    const message = await onSave(categoryId);
    setApplying(false);
    if (message) setApplyError(message);
  }

  // recent의 카테고리 변경: 칩을 먼저 바꾸고, 실패하면 이전 카테고리로 되돌린다
  async function change(next: string, previous: string | null) {
    if (!onChangeCategory) return;
    setApplying(true);
    setApplyError(null);
    const message = await onChangeCategory(next);
    setApplying(false);
    if (message) {
      setCategoryId(previous);
      setApplyError(message);
    }
  }

  const source = [link.thumbnailUrl, link.thumbnailFallbackUrl].find(
    (s): s is string => !!s && !broken.includes(s),
  );
  const title = link.displayTitle ?? link.title ?? origin(link.url);

  // 제목 수정(⋯ → 제목 수정): 지금 보이는 제목을 채운 입력칸. Enter·[저장] 저장, Esc·[취소] 닫기
  function startRename() {
    setMenuOpen(false);
    setDraft(title);
    setRenameError(null);
    setRenaming(true);
    requestAnimationFrame(() => titleBox.current?.select());
  }

  function stopRename() {
    setRenaming(false);
    setRenameError(null);
    requestAnimationFrame(() => moreButton.current?.focus());
  }

  async function saveRename() {
    if (!onRename || renameSaving) return;
    if (draft.trim() === title) return stopRename();
    setRenameSaving(true);
    const r = await onRename(draft);
    setRenameSaving(false);
    if (r.ok) stopRename();
    else setRenameError(r.message);
  }

  return (
    <article
      aria-label="최근 추가한 링크"
      // 2026-12-04(FEAT-009 AC-14): 즐겨찾기와 나란히 놓이며 폭이 좁아져 버튼 줄을 늘 아래로 내린다
      className="flex flex-col gap-4 rounded-[20px] bg-surface p-3.5 shadow-[0_1px_2px_var(--shadow-soft),0_8px_24px_var(--shadow-soft)] md:p-5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-muted">
          {link.memo != null ? (
            <span className="absolute inset-0 overflow-hidden bg-memo-paper p-2 text-[10px] leading-[14px] break-words whitespace-pre-wrap text-foreground/80">
              {link.memo}
            </span>
          ) : source ? (
            <Image
              key={source}
              src={source}
              alt=""
              fill
              sizes="112px"
              unoptimized
              referrerPolicy="no-referrer"
              onError={() => setBroken((b) => [...b, source])}
              className="object-cover"
            />
          ) : link.url === null ? null : (
            <FaviconTile
              faviconUrl={link.faviconUrl}
              pageUrl={link.url}
              size="sm"
            />
          )}
        </span>
        <div className="min-w-0 flex-1">
          {renaming ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`triage-title-${link.id}`} className="sr-only">
                제목
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={titleBox}
                  id={`triage-title-${link.id}`}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setRenameError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      stopRename();
                    } else if (
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      void saveRename();
                    }
                  }}
                  aria-invalid={!!renameError || undefined}
                  aria-describedby={
                    renameError ? `triage-title-err-${link.id}` : undefined
                  }
                  placeholder="비워 두면 페이지 제목을 써요"
                  className={`min-h-11 min-w-0 flex-1 kp-field text-sm ${renameError ? "border-destructive" : ""}`}
                />
                <button
                  type="button"
                  onClick={stopRename}
                  className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-medium text-muted-foreground focus-visible:focus-ring"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => void saveRename()}
                  disabled={renameSaving}
                  className="min-h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:focus-ring disabled:opacity-50"
                >
                  저장
                </button>
              </div>
              {renameError && (
                <p
                  id={`triage-title-err-${link.id}`}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {renameError}
                </p>
              )}
            </div>
          ) : (
            <EntryLink
              bookmark={link}
              onOpen={onOpen}
              // 줄을 아래로 내려 폭이 남으니 제목은 두 줄까지(2026-12-04)
              className="line-clamp-2 text-sm font-bold break-all hover:underline focus-visible:focus-ring md:text-[15px]"
            >
              {title}
            </EntryLink>
          )}
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {link.meta ?? origin(link.url)}
          </p>
          {/* 분류 줄(2026-11-22): 태그가 없으면 그리지 않는다 */}
          {!!link.tags?.length && (
            <ul
              aria-label="태그"
              className="mt-1.5 flex flex-wrap items-center gap-1.5"
            >
              {link.tags.map((t) => (
                <li
                  key={t.id}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium"
                >
                  #{t.name}
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* ⋯ 메뉴(2026-12-04): 우선 제목 수정만. 링크 수정 모달(LINK-03) 입구는 나중에 */}
        {(onRename || canChange) && !renaming && (
          <Popover.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Popover.Trigger
              ref={moreButton}
              aria-label={`${title} 더 보기`}
              className="-mt-1 -mr-1 inline-flex size-10 shrink-0 items-center justify-center self-start rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:focus-ring"
            >
              <HomeIcon name="more" size={20} />
            </Popover.Trigger>
            <Popover.Content
              aria-label="링크 메뉴"
              onCloseAutoFocus={(e) => {
                if (!changeAfterMenu.current) return;
                changeAfterMenu.current = false;
                e.preventDefault();
                setChanging(true);
              }}
              side="bottom"
              align="end"
              sideOffset={4}
              collisionPadding={8}
              className="z-50 w-40 rounded-xl border border-border-subtle bg-surface p-1.5 shadow-[0_8px_24px_var(--shadow-soft)]"
            >
              {onRename && (
                <button
                  type="button"
                  onClick={startRename}
                  className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-muted focus-visible:focus-ring"
                >
                  제목 수정
                </button>
              )}
              {canChange && (
                <button
                  type="button"
                  onClick={() => {
                    changeAfterMenu.current = true;
                    setMenuOpen(false);
                  }}
                  className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-muted focus-visible:focus-ring"
                >
                  카테고리 변경
                </button>
              )}
            </Popover.Content>
          </Popover.Root>
        )}
      </div>
      {recent ? (
        // 다 정리한 뒤: 할 일이 아니라 보는 카드. 카테고리는 칩으로만, 바꾸기는 ⋯ 메뉴에서
        <div className="flex items-center gap-2 border-t border-border-subtle pt-4">
          {changing ? (
            <CategoryPicker
              defaultOpen
              value={categoryId}
              categories={categories}
              onSelect={(next) => {
                const previous = categoryId;
                setCategoryId(next);
                setChanging(false);
                if (appliedOnCreate.current === next) {
                  appliedOnCreate.current = null;
                  return;
                }
                void change(next, previous);
              }}
              onCreate={
                onCreate &&
                (async (name) => {
                  const r = await onCreate(name);
                  if (r.ok) appliedOnCreate.current = r.categoryId;
                  return r;
                })
              }
              onPin={onPin}
            />
          ) : categoriesReady ? (
            <span className="inline-flex min-h-8 min-w-0 items-center gap-1.5 rounded-full bg-muted px-3 text-sm font-medium">
              <HomeIcon name="folder" size={15} />
              <span className="truncate">
                {currentCategory?.name ?? "미분류"}
              </span>
            </span>
          ) : (
            // 목록을 못 받았는데 "미분류"로 보이면 사실과 다르다
            <CategoriesUnavailable
              status={categoriesStatus}
              onRetry={onRetryCategories}
            />
          )}
          <button
            type="button"
            onClick={onSkip}
            disabled={applying}
            className="ml-auto min-h-11 shrink-0 rounded-xl bg-muted px-4 text-sm font-medium focus-visible:focus-ring disabled:opacity-50"
          >
            다음
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 border-t border-border-subtle pt-4 md:flex-row md:items-start">
          {creating ? (
            // FEAT-008 AC-13 만드는 중: 입력칸 + [취소] [저장]. Enter면 저장, Esc면 취소
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center gap-2">
                <label
                  htmlFor={`triage-new-cat-${link.id}`}
                  className="sr-only"
                >
                  새 카테고리 이름
                </label>
                <input
                  ref={nameBox}
                  id={`triage-new-cat-${link.id}`}
                  type="text"
                  value={name}
                  placeholder="카테고리 이름"
                  aria-invalid={tooLong || !!error ? true : undefined}
                  aria-describedby={
                    tooLong || error
                      ? `triage-new-cat-err-${link.id}`
                      : undefined
                  }
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void submitName();
                    }
                    if (e.key === "Escape") setCreating(false);
                  }}
                  className="min-h-11 min-w-0 flex-1 kp-field text-sm"
                />
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-medium text-muted-foreground focus-visible:focus-ring"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => void submitName()}
                  disabled={!canCreate}
                  className="min-h-11 shrink-0 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground focus-visible:focus-ring disabled:bg-muted disabled:text-muted-foreground"
                >
                  저장
                </button>
              </div>
              {(tooLong || error) && (
                <p
                  id={`triage-new-cat-err-${link.id}`}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {error ?? NAME_INVALID_MESSAGE}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {!categoriesReady && (
                <CategoriesUnavailable
                  status={categoriesStatus}
                  onRetry={onRetryCategories}
                />
              )}
              {categories.length > 0 && (
                <CategoryPicker
                  value={categoryId}
                  categories={categories}
                  onSelect={setCategoryId}
                  onCreate={onCreate}
                  onPin={onPin}
                />
              )}
              {categoriesReady &&
                categories.length === 0 &&
                createCategory &&
                (onCreate ? (
                  <button
                    type="button"
                    onClick={startCreating}
                    className="inline-flex min-h-11 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-dashed border-muted-foreground/60 px-3.5 text-sm font-medium focus-visible:focus-ring md:flex-none"
                  >
                    <HomeIcon name="plus" size={16} />
                    카테고리 만들기
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-disabled="true"
                    title="준비 중"
                    className="inline-flex min-h-11 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-dashed border-muted-foreground/60 px-3.5 text-sm font-medium focus-visible:focus-ring md:flex-none"
                  >
                    <HomeIcon name="plus" size={16} />
                    카테고리 만들기
                    <span className="sr-only">(준비 중)</span>
                  </button>
                ))}
              {categories.length > 0 ? (
                // 고른 카테고리가 없으면 저장할 것이 없다(시안 ①)
                <button
                  type="button"
                  onClick={() => void save()}
                  aria-disabled={categoryId && !applying ? undefined : "true"}
                  aria-busy={applying || undefined}
                  aria-describedby={applyError ? applyErrorId : undefined}
                  title={categoryId ? undefined : "카테고리를 골라 주세요"}
                  className={`min-h-11 shrink-0 rounded-xl px-5 text-sm font-semibold focus-visible:focus-ring ${
                    categoryId && !applying
                      ? "bg-primary text-primary-foreground"
                      : "cursor-default bg-muted text-muted-foreground"
                  }`}
                >
                  저장
                </button>
              ) : (
                createCategory && (
                  // 고를 카테고리가 없어 아직 저장할 것이 없다(먼저 만들어야 한다)
                  <button
                    type="button"
                    aria-disabled="true"
                    title={
                      !categoriesReady
                        ? "카테고리를 불러온 뒤 저장할 수 있어요"
                        : onCreate
                          ? "카테고리를 먼저 만들어 주세요"
                          : "준비 중"
                    }
                    className="min-h-11 shrink-0 cursor-default rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground opacity-50 focus-visible:focus-ring"
                  >
                    저장
                    {!onCreate && <span className="sr-only"> (준비 중)</span>}
                  </button>
                )
              )}
            </div>
          )}
          <button
            type="button"
            onClick={onSkip}
            disabled={applying}
            className="min-h-11 shrink-0 rounded-xl bg-muted px-4 text-sm font-medium focus-visible:focus-ring disabled:opacity-50"
          >
            건너뛰기
          </button>
        </div>
      )}
      {applyError && (
        <p id={applyErrorId} role="alert" className="text-xs text-destructive">
          {applyError}
        </p>
      )}
    </article>
  );
}

// 카테고리 목록을 아직 못 받았거나 받지 못했을 때 고르기 자리에 둔다
function CategoriesUnavailable({
  status,
  onRetry,
}: {
  status: "pending" | "error" | "success";
  onRetry?: () => void;
}) {
  if (status === "pending") {
    return (
      <span role="status" className="text-xs text-muted-foreground">
        카테고리를 불러오는 중이에요…
      </span>
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span role="alert" className="text-xs text-destructive">
        카테고리를 불러오지 못했어요.
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-medium focus-visible:focus-ring"
        >
          다시 시도
        </button>
      )}
    </span>
  );
}
