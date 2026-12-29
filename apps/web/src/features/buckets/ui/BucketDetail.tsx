"use client";

import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useBookmarksControllerBulkCategory } from "@keepio/api-client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  KIND_LABEL,
  LinkEditModal,
  LinkIcon,
  ServerMessageError,
  useInvalidateBookmarkLists,
} from "@/features/bookmarks";
import {
  BulkCategoryModal,
  useCategories,
  useCreateCategory,
} from "@/features/categories";
import { ShareModal } from "@/features/publications";
import { bucketCover } from "@/shared/lib/bucket-art";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { submit } from "@/shared/lib/server-message";
import { FormError, Notice } from "@/shared/ui/FormParts";
import { useToast } from "@/shared/ui/Toast";
import { relativeTime } from "../lib/relative-time";
import {
  type BucketItemResponse,
  type BucketItemSort,
  useBucket,
  useBucketActions,
  useBucketItems,
} from "../model/useBuckets";
import { AddLinksPanel } from "./AddLinksPanel";
import { AddToBucketModal } from "./AddToBucketModal";
import { DeleteBucketDialog } from "./BucketsHome";
import { BucketFormModal } from "./BucketFormModal";
import { BucketItemRow } from "./BucketItemRow";
import { BucketMemo } from "./BucketMemo";
import { BucketSelectionBar } from "./BucketSelectionBar";
import { CoverPickerModal } from "@/shared/ui/CoverPickerModal";
import { MenuButton, type MenuItem } from "./MenuButton";

const SORTS: { value: BucketItemSort; label: string }[] = [
  { value: "manual", label: "직접 순서" },
  { value: "added_desc", label: "최근 추가순" },
  { value: "added_asc", label: "오래된순" },
  { value: "title", label: "제목순" },
];
const VIEWS = [
  { view: "list", label: "목록으로 보기", icon: "list" },
  { view: "grid", label: "카드로 보기", icon: "grid" },
] as const;
// 찾기 입력이 멈춘 뒤 요청한다
const SEARCH_DELAY_MS = 300;
export const COMPARE_MIN = 2;
export const COMPARE_MAX = 4;

// BKT-02 버킷 상세(FEAT-016 AC-12~18). 기본 정렬 = 직접 순서(이 버킷 안 우선순위, 위가 먼저 볼 링크).
// 순서·버킷 메모는 서버(연결 행)가 갖고, 끄는 동안의 자리만 화면이 잠깐 들고 있다가 저장 뒤 서버 순서로 맞춘다.
// AI에서 활용(MCP)은 아직 없어 버튼을 그리지 않는다
export function BucketDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const bucket = useBucket(id);
  const actions = useBucketActions();
  const invalidateLinks = useInvalidateBookmarkLists();
  const bulkCategory = useBookmarksControllerBulkCategory();
  const categories = useCategories();
  const createCategory = useCreateCategory();

  const [sort, setSort] = useState<BucketItemSort>("manual");
  const [view, setView] = useState<"list" | "grid">("list");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const items = useBucketItems(id, sort, query);
  // 끌어 놓은 뒤 저장이 끝날 때까지의 화면 순서(낙관적). null이면 서버 순서
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  // [비교하기]로 들어온 선택 모드(체크박스를 늘 보인다)
  const [compareMode, setCompareMode] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [memoId, setMemoId] = useState<string | null>(null);
  const [addOther, setAddOther] = useState<string[] | null>(null);
  const [categoryModal, setCategoryModal] = useState(false);
  const [headerDialog, setHeaderDialog] = useState<
    "edit" | "cover" | "delete" | "share" | null
  >(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    const timer = setTimeout(() => setQuery(queryInput), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [queryInput]);

  const serverItems = items.data ?? [];
  const byId = new Map(serverItems.map((item) => [item.bookmark.id, item]));
  const list: BucketItemResponse[] = localOrder
    ? localOrder.flatMap((x) => byId.get(x) ?? [])
    : serverItems;
  const ids = list.map((item) => item.bookmark.id);
  // 다시 받은 목록에 없는 링크는 선택에서 빠진다
  const selected = picked.filter((x) => ids.includes(x));
  const manual = sort === "manual" && !query;
  const selecting = compareMode || selected.length > 0;
  const blocking =
    editId !== null || addOther !== null || categoryModal || headerDialog;

  // Esc로 선택을 푼다(입력칸·메뉴·모달의 Esc는 각자 먼저 처리한다)
  useEffect(() => {
    if (!selecting || blocking) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (e.key !== "Escape" || target?.closest("input, textarea")) return;
      setPicked([]);
      setCompareMode(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selecting, blocking]);

  // AC-14. 순서 저장(끌기·맨 위로·위로·아래로). 실패하면 서버 순서로 돌아가고 서버 문구를 띄운다
  async function saveOrder(next: string[]) {
    setLocalOrder(next);
    const r = await actions.reorder(id, next);
    setLocalOrder(null);
    if (!r.ok) toast(r.message, "error");
  }

  function moveToTop(targets: string[]) {
    const ordered = ids.filter((x) => targets.includes(x));
    void saveOrder([...ordered, ...ids.filter((x) => !targets.includes(x))]);
  }

  function moveBy(target: string, delta: -1 | 1) {
    const from = ids.indexOf(target);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= ids.length) return;
    void saveOrder(arrayMove(ids, from, to));
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    void saveOrder(arrayMove(ids, from, to));
  }

  // AC-09. 바로 빼고 되돌리기 토스트. 되돌리면 같은 링크를 넣고 순서·메모를 빼기 전으로 돌린다
  async function removeFromBucket(targets: string[]) {
    const before = [...ids];
    const notes = list
      .filter((item) => targets.includes(item.bookmark.id) && item.note)
      .map((item) => ({ id: item.bookmark.id, note: item.note as string }));
    const r = await actions.removeItems(id, targets);
    if (!r.ok) {
      toast(r.message, "error");
      return;
    }
    setPicked((list) => list.filter((x) => !targets.includes(x)));
    toast(
      targets.length === 1
        ? "버킷에서 뺐어요"
        : `${targets.length}개를 버킷에서 뺐어요`,
      "success",
      {
        label: "되돌리기",
        onAction: () => void undoRemove(targets, before, notes),
      },
    );
  }

  async function undoRemove(
    targets: string[],
    before: string[],
    notes: { id: string; note: string }[],
  ) {
    const added = await actions.add([id], targets);
    if (!added.ok) {
      toast(added.message, "error");
      return;
    }
    const ordered = await actions.reorder(id, before);
    if (!ordered.ok) toast(ordered.message, "error");
    for (const n of notes) await actions.setNote(id, n.id, n.note);
  }

  function toggle(target: string, checked: boolean) {
    setPicked((list) =>
      checked
        ? [...list.filter((x) => x !== target), target]
        : list.filter((x) => x !== target),
    );
  }

  function clearSelection() {
    setPicked([]);
    setCompareMode(false);
  }

  function openCompare(targets: string[]) {
    router.push(`/buckets/${id}/compare?ids=${targets.join(",")}`);
  }

  if (bucket.isPending) return <Notice>불러오는 중이에요…</Notice>;
  if (bucket.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <FormError
          id="bucket-error"
          message={
            bucket.error instanceof ServerMessageError
              ? bucket.error.message
              : NETWORK_ERROR_MESSAGE
          }
        />
        <Link
          href="/buckets"
          className="text-sm font-semibold underline-offset-2 hover:underline focus-visible:focus-ring"
        >
          버킷 목록으로
        </Link>
      </div>
    );
  }
  const info = bucket.data;
  const shared = info.publication?.active ?? false;
  const empty = items.isSuccess && serverItems.length === 0 && !query;
  const editing = list.find((item) => item.bookmark.id === editId)?.bookmark;

  function rowMenu(item: BucketItemResponse, index: number): MenuItem[] {
    const b = item.bookmark;
    const menu: MenuItem[] = [];
    if (manual) {
      menu.push(
        {
          label: "맨 위로",
          icon: "to-top",
          disabled: index === 0,
          onSelect: () => moveToTop([b.id]),
        },
        {
          label: "위로",
          icon: "arrow-up",
          mobileOnly: true,
          disabled: index === 0,
          hint: index > 0 ? `${index + 1} → ${index}` : undefined,
          onSelect: () => moveBy(b.id, -1),
        },
        {
          label: "아래로",
          icon: "arrow-down",
          mobileOnly: true,
          disabled: index === ids.length - 1,
          hint:
            index < ids.length - 1 ? `${index + 1} → ${index + 2}` : undefined,
          onSelect: () => moveBy(b.id, 1),
        },
      );
    }
    menu.push(
      {
        label: item.note ? "버킷 메모 수정" : "버킷 메모 쓰기",
        icon: "pencil",
        separated: manual,
        onSelect: () => setMemoId(b.id),
      },
      {
        label: `${KIND_LABEL[b.kind]} 수정`,
        icon: "image",
        onSelect: () => setEditId(b.id),
      },
      {
        label: "다른 버킷에도 넣기",
        icon: "folder-plus",
        onSelect: () => setAddOther([b.id]),
      },
      {
        label: "버킷에서 빼기",
        icon: "folder-minus",
        destructive: true,
        separated: true,
        onSelect: () => void removeFromBucket([b.id]),
      },
    );
    return menu;
  }

  const rows = list.map((item, index) => (
    <BucketItemRow
      key={item.bookmark.id}
      bookmark={item.bookmark}
      index={index}
      view={view}
      manual={manual}
      selected={selected.includes(item.bookmark.id)}
      selectAlways={selecting}
      onToggle={(checked) => toggle(item.bookmark.id, checked)}
      onOpen={() => setEditId(item.bookmark.id)}
      menu={rowMenu(item, index)}
      memo={
        <BucketMemo
          title={item.bookmark.displayTitle}
          note={item.note}
          editing={memoId === item.bookmark.id}
          compact={view === "grid"}
          isPublic={shared && info.publication?.showNotes}
          onEdit={() => setMemoId(item.bookmark.id)}
          onCancel={() => setMemoId(null)}
          onSave={async (note) => {
            const r = await actions.setNote(id, item.bookmark.id, note);
            if (!r.ok) return r.message;
            setMemoId(null);
            return null;
          }}
        />
      }
    />
  ));

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/buckets"
        className="-mb-2 inline-flex min-h-9 items-center gap-1 self-start rounded-lg text-sm text-muted-foreground hover:text-foreground focus-visible:focus-ring"
      >
        <LinkIcon name="back" size={16} />
        버킷
      </Link>

      {/* 버킷 머리 */}
      <section aria-labelledby="bucket-name" className="flex flex-col gap-4">
        <div className="flex items-start gap-4 md:gap-5">
          <span className="relative h-16 w-22 shrink-0 overflow-hidden rounded-[14px] bg-muted md:h-24 md:w-33 md:rounded-[18px]">
            <Image
              src={bucketCover(info)}
              alt=""
              fill
              sizes="132px"
              className="object-cover"
            />
          </span>
          <div className="min-w-0 flex-1">
            <h1
              id="bucket-name"
              className="text-[19px] font-bold tracking-[-0.01em] break-words md:text-[22px]"
            >
              {info.title}
              {shared && (
                <span className="ml-2 inline-flex min-h-6 items-center rounded-full bg-success/10 px-2.5 align-middle text-xs font-bold tracking-normal text-success">
                  공유 중
                </span>
              )}
            </h1>
            <p className="mt-1 text-[13px] text-muted-foreground md:text-sm">
              링크 {info.itemCount}개 · {relativeTime(info.updatedAt)} 업데이트
            </p>
            {info.description && (
              <p className="mt-2 text-sm text-foreground/85 md:text-[15px]">
                {info.description}
              </p>
            )}
          </div>
          <MenuButton
            label="버킷 메뉴: 이름·상세정보 수정, 표지 바꾸기, 버킷 삭제"
            title={info.title}
            items={[
              {
                label: "이름·상세정보 수정",
                icon: "pencil",
                onSelect: () => setHeaderDialog("edit"),
              },
              {
                label: "표지 바꾸기",
                icon: "image",
                onSelect: () => setHeaderDialog("cover"),
              },
              {
                label: "버킷 삭제",
                icon: "trash",
                destructive: true,
                separated: true,
                onSelect: () => setHeaderDialog("delete"),
              },
            ]}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-expanded={adding}
            aria-controls="bucket-add-panel"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring md:flex-none"
          >
            <LinkIcon name="plus" size={16} />
            링크 추가
          </button>
          {!empty && serverItems.length >= COMPARE_MIN && (
            <button
              type="button"
              aria-pressed={compareMode}
              onClick={() => {
                setCompareMode((v) => !v);
                setPicked([]);
              }}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold focus-visible:focus-ring aria-pressed:border-primary md:flex-none"
            >
              <LinkIcon name="compare" size={16} />
              비교하기
              <span className="hidden text-xs font-medium text-muted-foreground md:inline">
                2~4개 골라 나란히
              </span>
            </button>
          )}
          {/* FEAT-018 AC-07. 링크가 없으면 공유할 것이 없다. 이미 공유 중이면 끌 수 있게 늘 보인다 */}
          {(shared || info.itemCount > 0) && (
            <button
              type="button"
              onClick={() => setHeaderDialog("share")}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold focus-visible:focus-ring md:w-auto"
            >
              <LinkIcon name="link" size={16} />
              {shared ? "공유 관리" : "공유 페이지 만들기"}
            </button>
          )}
        </div>
      </section>

      {adding && (
        <AddLinksPanel bucketId={id} onClose={() => setAdding(false)} />
      )}

      {compareMode && (
        <p
          role="status"
          className="rounded-xl bg-muted px-4 py-3 text-sm font-medium"
        >
          비교할 링크를 2~4개 골라 주세요. ({selected.length}개 고름)
        </p>
      )}

      {empty ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-border px-6 py-14 text-center">
          <p className="text-base font-bold">아직 링크가 없어요</p>
          <p className="text-sm text-muted-foreground">
            저장한 링크에서 골라 넣어 보세요.
          </p>
          {!adding && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring"
            >
              <LinkIcon name="plus" size={16} />
              링크 추가
            </button>
          )}
        </div>
      ) : (
        <section aria-labelledby="bucket-list" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {ids.length > 0 && (
                <label className="relative hidden size-11 cursor-pointer items-center justify-center md:flex">
                  <input
                    type="checkbox"
                    checked={ids.length > 0 && selected.length === ids.length}
                    onChange={(e) => setPicked(e.target.checked ? ids : [])}
                    aria-label="이 버킷의 링크 모두 선택"
                    className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="kp-thumb-check size-[22px] rounded-[7px] shadow-none! peer-focus-visible:focus-ring"
                  />
                </label>
              )}
              <h2 id="bucket-list" className="text-base font-bold">
                링크{" "}
                <span className="text-sm font-medium text-muted-foreground">
                  {info.itemCount}개
                </span>
              </h2>
            </div>
            <div className="flex w-full items-center gap-2 md:w-auto">
              <div className="relative min-w-0 flex-1 md:w-56 md:flex-none">
                <label htmlFor="bucket-q" className="sr-only">
                  이 버킷에서 찾기
                </label>
                <input
                  id="bucket-q"
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="이 버킷에서 찾기"
                  className="min-h-11 w-full kp-field text-sm"
                />
              </div>
              <label htmlFor="bucket-sort" className="sr-only">
                정렬
              </label>
              <select
                id="bucket-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as BucketItemSort)}
                className="min-h-11 shrink-0 rounded-xl border border-border-subtle bg-surface px-3 text-sm focus-visible:focus-ring"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div
                role="group"
                aria-label="보기 방식"
                className="hidden shrink-0 rounded-xl border border-border-subtle bg-surface p-1 md:flex"
              >
                {VIEWS.map((v) => (
                  <button
                    key={v.view}
                    type="button"
                    aria-pressed={view === v.view}
                    aria-label={v.label}
                    title={v.label}
                    onClick={() => setView(v.view)}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:focus-ring aria-pressed:bg-muted aria-pressed:text-foreground"
                  >
                    <LinkIcon name={v.icon} size={18} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          {manual && ids.length > 1 && (
            <p className="text-[13px] text-muted-foreground">
              위에 있을수록 먼저 볼 링크예요. ⋮⋮를 끌거나 ⋯ 메뉴의 &quot;맨
              위로&quot;로 옮기세요.
            </p>
          )}
          {items.isError ? (
            <FormError
              id="bucket-items-error"
              message={
                items.error instanceof ServerMessageError
                  ? items.error.message
                  : NETWORK_ERROR_MESSAGE
              }
            />
          ) : items.isPending ? (
            <Notice>불러오는 중이에요…</Notice>
          ) : list.length === 0 ? (
            <Notice>일치하는 링크가 없어요.</Notice>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
              accessibility={{
                screenReaderInstructions: {
                  draggable:
                    "Space를 눌러 잡고, 위아래 화살표로 옮긴 뒤 Space로 놓아요. Esc로 취소해요.",
                },
                announcements: {
                  onDragStart: () => "잡았어요.",
                  onDragOver: ({ over }) =>
                    over ? `${ids.indexOf(String(over.id)) + 1}번째 자리` : "",
                  onDragEnd: ({ over }) =>
                    over
                      ? `${ids.indexOf(String(over.id)) + 1}번째로 옮겼어요.`
                      : "제자리에 놓았어요.",
                  onDragCancel: () => "옮기기를 취소했어요.",
                },
              }}
            >
              <SortableContext
                items={ids}
                strategy={
                  view === "grid"
                    ? rectSortingStrategy
                    : verticalListSortingStrategy
                }
              >
                <ul
                  aria-busy={items.isFetching || undefined}
                  className={
                    view === "grid"
                      ? "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4"
                      : "divide-y divide-border-subtle rounded-[20px] bg-surface shadow-[0_1px_2px_var(--shadow-soft),0_6px_18px_var(--shadow-soft)]"
                  }
                >
                  {rows}
                </ul>
              </SortableContext>
            </DndContext>
          )}
          {selecting && (
            <BucketSelectionBar
              count={selected.length}
              manual={manual}
              compareMin={COMPARE_MIN}
              compareMax={COMPARE_MAX}
              onCompare={() => openCompare(selected)}
              onTop={() => {
                moveToTop(selected);
                clearSelection();
              }}
              onAddOther={() => setAddOther(selected)}
              onCategory={() => setCategoryModal(true)}
              onRemove={() => void removeFromBucket(selected)}
              onClear={clearSelection}
            />
          )}
        </section>
      )}

      {editing && (
        <LinkEditModal
          key={editing.id}
          bookmark={editing}
          sharedNotice
          onClose={(saved) => {
            setEditId(null);
            if (saved) void actions.invalidate({ links: true });
          }}
        />
      )}
      {addOther && (
        <AddToBucketModal
          bookmarkIds={addOther}
          onClose={(added) => {
            setAddOther(null);
            if (added && addOther.length > 1) clearSelection();
          }}
        />
      )}
      {categoryModal && (
        <BulkCategoryModal
          count={selected.length}
          categories={categories.data?.items ?? []}
          onCreate={createCategory}
          onClose={() => setCategoryModal(false)}
          onApply={async (categoryId) => {
            const r = await submit(
              () =>
                bulkCategory.mutateAsync({
                  data: { ids: selected, categoryId },
                }),
              (res) => res.status === 200,
            );
            if (!r.ok) return r.message;
            await Promise.all([actions.invalidate(), invalidateLinks()]);
            setCategoryModal(false);
            clearSelection();
            return null;
          }}
        />
      )}
      {headerDialog === "edit" && (
        <BucketFormModal
          mode="edit"
          initial={{ title: info.title, description: info.description ?? "" }}
          onClose={() => setHeaderDialog(null)}
          onSubmit={async (input) => {
            const r = await actions.update(id, input);
            if (!r.ok) return r.message;
            setHeaderDialog(null);
            return null;
          }}
        />
      )}
      {headerDialog === "cover" && (
        <CoverPickerModal
          bucket={info}
          onClose={() => setHeaderDialog(null)}
          onSave={async (coverArt) => {
            const r = await actions.update(id, { coverArt });
            if (!r.ok) return r.message;
            setHeaderDialog(null);
            return null;
          }}
        />
      )}
      {headerDialog === "share" && (
        <ShareModal
          bucket={info}
          publication={info.publication}
          noteCount={info.noteCount}
          onClose={() => setHeaderDialog(null)}
        />
      )}
      {headerDialog === "delete" && (
        <DeleteBucketDialog
          title={info.title}
          shared={shared}
          onCancel={() => setHeaderDialog(null)}
          onConfirm={async () => {
            const r = await actions.remove(id);
            if (!r.ok) {
              toast(r.message, "error");
              return;
            }
            toast("버킷을 삭제했어요");
            router.push("/buckets");
          }}
        />
      )}
    </div>
  );
}
