"use client";

import {
  useBookmarksControllerBulkCategory,
  useBookmarksControllerRemove,
} from "@keepio/api-client";
import { useEffect, useRef, useState } from "react";
import {
  type CategoryChip,
  BulkCategoryModal,
  CategoryChips,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useMergeCategory,
  useRenameCategory,
  useSetCategoryPinned,
} from "@/features/categories";
import { submit } from "@/shared/lib/server-message";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import {
  type BookmarkFilter,
  useBookmarkPages,
  useInvalidateBookmarkLists,
} from "../model/useBookmarkPages";
import { BookmarkList, type ListView } from "./BookmarkList";
import { LinkIcon } from "./LinkIcons";
import { SaveLinkCard } from "./SaveLinkCard";
import { SelectionBar } from "./SelectionBar";

const VIEWS: { view: ListView; label: string; icon: "list" | "grid" }[] = [
  { view: "list", label: "목록으로 보기", icon: "list" },
  { view: "grid", label: "카드로 보기", icon: "grid" },
];
// 여러 개 삭제 때 한꺼번에 보내는 요청 수(FEAT-011 AC-09)
const DELETE_CONCURRENCY = 4;

// 내 링크(LINK-01): 저장 카드 → 카테고리 칩 줄(CAT-01) → 고른 칩 이름의 목록(목록형/카드형).
// 칩은 전체 · 미분류 · 카테고리들. 거르기는 서버(FEAT-008 AC-11). 고른 칩 이름이 목록 제목이 된다.
// 보기 방식·고른 칩·고른 링크는 화면 상태라 새로고침하면 사라진다. 칩을 바꾸면 고른 링크를 푼다.
// FEAT-011 AC-06~10: 썸네일 안 체크박스로 고르고, 하나라도 고르면 아래 작업 막대. 모바일은 "선택"으로 선택 모드.
// 검색·정렬·태그 필터·버킷 지정은 서버(검색)가 생기면 붙인다
// FEAT-016 AC-10. "버킷에 추가" 모달은 버킷 기능이 그린다(기능 경계: bookmarks는 buckets를 모른다)
export type AddToBucketSlot = (props: {
  bookmarkIds: string[];
  // added: 하나라도 넣었으면 true(고른 링크를 푼다)
  onClose: (added: boolean) => void;
}) => React.ReactNode;

export function AllLinks({
  renderAddToBucket,
}: {
  renderAddToBucket?: AddToBucketSlot;
} = {}) {
  const [view, setView] = useState<ListView>("list");
  const categories = useCategories();
  const createCategory = useCreateCategory();
  const deleteCategory = useDeleteCategory();
  const setPinned = useSetCategoryPinned();
  const renameCategory = useRenameCategory();
  const mergeCategory = useMergeCategory();
  // 홈 즐겨찾기 "전체 보기"(/links?chip=favorite)로 오면 즐겨찾기 칩을 고른 채 시작한다(FEAT-015 AC-06)
  const [chosen, setChosen] = useState<CategoryChip>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("chip") === "favorite"
      ? { kind: "favorite" }
      : { kind: "all" },
  );
  const categoryList = categories.data?.items ?? [];
  // 고른 카테고리가 사라지면(다른 화면에서 삭제 등) 전체로 본다
  const chip: CategoryChip =
    chosen.kind === "category" &&
    categories.data &&
    !categoryList.some((c) => c.id === chosen.id)
      ? { kind: "all" }
      : chosen;
  const filter = chipFilter(chip);
  const title =
    chip.kind === "all"
      ? "전체"
      : chip.kind === "favorite"
        ? "즐겨찾기"
        : chip.kind === "uncategorized"
          ? "미분류"
          : (categoryList.find((c) => c.id === chip.id)?.name ?? "전체");
  const pages = useBookmarkPages("active", filter);
  const remove = useBookmarksControllerRemove();
  const bulkCategory = useBookmarksControllerBulkCategory();
  const invalidate = useInvalidateBookmarkLists();
  const [picked, setPicked] = useState<string[]>([]);
  const [mobileMode, setMobileMode] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  // 버킷에 넣을 링크(선택 막대는 고른 링크, ⋯ 메뉴는 그 링크 하나)
  const [bucketTarget, setBucketTarget] = useState<{
    ids: string[];
    fromSelection: boolean;
  } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const allBox = useRef<HTMLInputElement>(null);
  // 펼친 저장 카드(null이면 접힘). url: ⌘V로 연 주소, n: 다시 열 때 칸을 새로 시작하는 키
  const [adding, setAdding] = useState<{ url?: string; n: number } | null>(
    null,
  );
  const addButton = useRef<HTMLButtonElement>(null);

  function closeAdd() {
    setAdding(null);
    addButton.current?.focus();
  }
  // LINK-03 수정 모달로 연 링크. 주소 ?edit=<id>와 맞춰 새로 고침·링크 전달로도 열린다
  // 주소에서 처음 한 번만 읽는다. 모달은 목록을 받은 뒤(브라우저)에만 그려지므로 서버 렌더와 어긋나지 않는다
  const [editId, setEditIdState] = useState<string | null>(() =>
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("edit"),
  );

  function setEditId(id: string | null) {
    setEditIdState(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("edit", id);
    else url.searchParams.delete("edit");
    window.history.replaceState(window.history.state, "", url);
  }

  const ids = pages.data?.pages.flatMap((p) => p.items.map((b) => b.id)) ?? [];
  const isAllEmpty = chip.kind === "all" && pages.isSuccess && ids.length === 0;
  // 다시 불러온 목록에 없는 링크(삭제됨 등)는 선택에서 빠진다(AC-10)
  const selected = picked.filter((id) => ids.includes(id));
  const selecting = mobileMode || selected.length > 0;
  const all = ids.length > 0 && selected.length === ids.length;
  const some = selected.length > 0 && !all;

  useEffect(() => {
    if (allBox.current) allBox.current.indeterminate = some;
  }, [some]);

  function clear() {
    setPicked([]);
    setMobileMode(false);
  }

  // Esc로 선택을 푼다(입력칸·메뉴의 Esc는 각자 먼저 처리한다. 수정 모달이 열려 있으면 모달이 쓴다)
  useEffect(() => {
    if (selected.length === 0 || editId || categoryModal || bucketTarget)
      return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (e.key !== "Escape" || target?.tagName === "INPUT") return;
      setPicked([]);
      setMobileMode(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected.length, editId, categoryModal, bucketTarget]);

  // 화면 아무 데서나 링크를 붙여 넣으면(입력칸 밖, 수정 모달이 닫혀 있을 때) 저장 카드를 그 주소로 연다
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        editId ||
        categoryModal ||
        bucketTarget ||
        target?.closest("input, textarea, [contenteditable='true']")
      ) {
        return;
      }
      const text = e.clipboardData?.getData("text").trim() ?? "";
      if (!/^https?:\/\/\S+$/i.test(text)) return;
      e.preventDefault();
      setAdding({ url: text, n: Date.now() });
    }
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [editId, categoryModal, bucketTarget]);

  function toggle(id: string, checked: boolean) {
    setResult(null);
    setPicked((list) =>
      checked
        ? [...list.filter((x) => x !== id), id]
        : list.filter((x) => x !== id),
    );
  }

  function toggleAll(checked: boolean) {
    setResult(null);
    setPicked(checked ? ids : []);
  }

  // AC-09. 고른 링크를 휴지통으로(기존 삭제 API를 4개씩). 실패한 것은 고른 채로 둔다
  async function deleteSelected() {
    const targets = [...selected];
    setDeleting(true);
    setResult(null);
    const failed: string[] = [];
    for (let i = 0; i < targets.length; i += DELETE_CONCURRENCY) {
      const chunk = targets.slice(i, i + DELETE_CONCURRENCY);
      const results = await Promise.all(
        chunk.map((id) =>
          submit(
            () => remove.mutateAsync({ id }),
            (res) => res.status === 204,
          ),
        ),
      );
      results.forEach((r, j) => {
        if (!r.ok) failed.push(chunk[j]);
      });
    }
    const moved = targets.length - failed.length;
    setPicked(failed);
    if (failed.length === 0) setMobileMode(false);
    setResult(
      [
        moved > 0 ? `${moved}개를 휴지통으로 옮겼어요.` : "",
        failed.length > 0
          ? `${failed.length}개는 옮기지 못했어요. 다시 시도해 주세요.`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
    setDeleting(false);
    await invalidate();
  }

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* 화면 제목 + [+ 링크 저장](2026-12-01): 저장 카드는 늘 펼쳐 두지 않고 누르면 목록 위에 펼친다.
          화면 아무 데서나 링크를 붙여 넣어도(⌘V) 그 주소가 채워진 채로 열린다 */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold tracking-[-0.01em]">내 링크</h1>
        <button
          ref={addButton}
          type="button"
          aria-expanded={adding !== null}
          aria-controls="links-save-card"
          onClick={() => (adding ? closeAdd() : setAdding({ n: Date.now() }))}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-save-action px-4 text-sm font-bold text-save-action-foreground focus-visible:focus-ring"
        >
          <LinkIcon name="plus" size={16} />
          링크 저장
        </button>
      </div>
      {adding && (
        <div id="links-save-card">
          <SaveLinkCard
            // ⌘V로 다시 열면 새 주소로 칸을 새로 시작한다
            key={adding.n}
            autoFocus
            defaultUrl={adding.url}
            onClose={closeAdd}
            onSaved={closeAdd}
          />
        </div>
      )}

      <section aria-labelledby="links-list" className="flex flex-col gap-4">
        <CategoryChips
          categories={categoryList}
          totalCount={categories.data?.totalCount}
          uncategorizedCount={categories.data?.uncategorizedCount}
          favoriteCount={categories.data?.favoriteCount}
          value={chip}
          onChange={(next) => {
            setChosen(next);
            clear();
            setResult(null);
          }}
          onCreate={createCategory}
          onDelete={deleteCategory}
          onPin={setPinned}
          onRename={renameCategory}
          onMerge={mergeCategory}
        />
        {/* 목록 묶음(제목·보기 방식·목록)을 흰 카드 + 그림자로 감싼다(2026-12-04 사용자 요청, 홈 즐겨찾기와 같은 면) */}
        <div className="flex flex-col gap-4 rounded-[20px] bg-surface p-4 shadow-[0_1px_2px_var(--shadow-soft),0_8px_24px_var(--shadow-soft)] md:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1">
              {/* 모두 선택: PC는 늘, 모바일은 선택 모드에서만. 고를 링크가 0개면 그리지 않는다 */}
              {ids.length > 0 && (
                <label
                  className={`relative size-11 shrink-0 cursor-pointer items-center justify-center ${
                    selecting ? "flex" : "hidden md:flex"
                  }`}
                >
                  <input
                    ref={allBox}
                    type="checkbox"
                    checked={all}
                    onChange={(e) => toggleAll(e.target.checked)}
                    aria-label="이 화면의 링크 모두 선택"
                    className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="kp-thumb-check size-[22px] rounded-[7px] shadow-none! peer-focus-visible:focus-ring"
                  />
                </label>
              )}
              <h2 id="links-list" className="truncate text-base font-bold">
                <span className={selecting ? "hidden md:inline" : ""}>
                  {title}
                </span>
                {selecting && (
                  <span className="md:hidden">{selected.length}개 선택</span>
                )}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {(ids.length > 0 || selecting) && (
                <button
                  type="button"
                  onClick={() => (selecting ? clear() : setMobileMode(true))}
                  className="min-h-11 rounded-lg px-3 text-sm font-semibold focus-visible:focus-ring md:hidden"
                >
                  {selecting ? "완료" : "선택"}
                </button>
              )}
              {!isAllEmpty && (
                <div
                  role="group"
                  aria-label="보기 방식"
                  className="flex rounded-xl border border-border-subtle bg-surface p-1"
                >
                  {VIEWS.map((v) => (
                    <button
                      key={v.view}
                      type="button"
                      aria-pressed={view === v.view}
                      aria-label={v.label}
                      title={v.label}
                      onClick={() => setView(v.view)}
                      className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:focus-ring aria-pressed:bg-muted aria-pressed:text-foreground"
                    >
                      <LinkIcon name={v.icon} size={20} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <p
            role="status"
            className={result ? "text-sm text-muted-foreground" : "sr-only"}
          >
            {result}
          </p>
          <BookmarkList
            status="active"
            view={view}
            filter={filter}
            editId={editId}
            onEditChange={setEditId}
            emptyMessage={
              chip.kind === "all"
                ? undefined
                : chip.kind === "favorite"
                  ? "즐겨찾기한 링크가 없어요. 목록의 ★을 눌러 추가해요."
                  : chip.kind === "uncategorized"
                    ? "미분류 링크가 없어요."
                    : "이 카테고리에 링크가 없어요."
            }
            emptyContent={
              isAllEmpty ? (
                <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                  <div
                    className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
                    aria-hidden="true"
                  >
                    <LinkIcon name="link" size={28} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold">
                      아직 저장한 링크가 없어요
                    </p>
                    <p className="text-sm text-muted-foreground">
                      나중에 다시 보고 싶은 페이지 주소를 저장해 보세요.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdding({ n: Date.now() })}
                    className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring"
                  >
                    첫 링크 저장하기
                  </button>
                </div>
              ) : undefined
            }
            selection={{ selected, onToggle: toggle, always: selecting }}
            bare
            onAddToBucket={
              renderAddToBucket
                ? (id) => setBucketTarget({ ids: [id], fromSelection: false })
                : undefined
            }
          />
        </div>
        {selecting && (
          <SelectionBar
            count={selected.length}
            showPc={selected.length > 0}
            deleting={deleting}
            onDelete={() => setConfirmDelete(true)}
            onCategory={() => setCategoryModal(true)}
            onBucket={
              renderAddToBucket
                ? () => setBucketTarget({ ids: selected, fromSelection: true })
                : undefined
            }
            onClear={clear}
          />
        )}
        {bucketTarget &&
          renderAddToBucket?.({
            bookmarkIds: bucketTarget.ids,
            onClose: (added) => {
              // 선택 막대에서 열었고 넣었으면 고른 링크를 푼다
              if (added && bucketTarget.fromSelection) clear();
              setBucketTarget(null);
            },
          })}
        {categoryModal && (
          <BulkCategoryModal
            count={selected.length}
            categories={categoryList}
            onCreate={createCategory}
            onClose={() => setCategoryModal(false)}
            onApply={async (categoryId) => {
              const response = await submit(
                () =>
                  bulkCategory.mutateAsync({
                    data: { ids: selected, categoryId },
                  }),
                (res) => res.status === 200,
              );
              if (!response.ok) return response.message;
              await invalidate();
              setCategoryModal(false);
              clear();
              return null;
            }}
          />
        )}
        {confirmDelete && (
          <ConfirmDialog
            title={`${selected.length}개 링크를 삭제할까요?`}
            description="선택한 링크를 휴지통으로 옮겨요. 휴지통에서 복구할 수 있어요."
            onCancel={() => setConfirmDelete(false)}
            onConfirm={deleteSelected}
          />
        )}
      </section>
    </div>
  );
}

function chipFilter(chip: CategoryChip): BookmarkFilter {
  if (chip.kind === "favorite") return { favorite: true };
  if (chip.kind === "uncategorized") return { uncategorized: true };
  if (chip.kind === "category") return { categoryId: chip.id };
  return {};
}
