"use client";

import {
  type BookmarkResponse,
  useBookmarksControllerRemove,
  useBookmarksControllerRestore,
} from "@keepio/api-client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { withEul } from "@/shared/lib/josa";
import { submit } from "@/shared/lib/server-message";
import { FormError, Notice } from "@/shared/ui/FormParts";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import {
  type BookmarkStatus,
  ServerMessageError,
  type BookmarkFilter,
  useBookmarkPages,
  useInvalidateBookmarkLists,
} from "../model/useBookmarkPages";
import { shareLink } from "../lib/share-link";
import { entrySubtitle, KIND_LABEL } from "../lib/entry-kind";
import { BookmarkThumb, thumbProps } from "./BookmarkThumb";
import { EntryLink } from "./EntryLink";
import { FavoriteButton } from "./FavoriteButton";
import { LinkEditModal } from "./LinkEditModal";
import { LinkIcon } from "./LinkIcons";
import { RowMenu } from "./RowMenu";

const ERROR_ID = "bookmark-list-error";

const EMPTY: Record<BookmarkStatus, string> = {
  active: "저장한 링크가 없어요.",
  deleted: "휴지통이 비어 있어요.",
};

export type ListView = "list" | "grid";

export type ListSelection = {
  selected: string[];
  onToggle: (id: string, checked: boolean) => void;
  // 체크박스를 늘 보일지(하나라도 골랐거나 모바일 선택 모드)
  always: boolean;
};

// FEAT-002 AC-10~13. 내 링크는 ★(FEAT-015)과 ⋯ 메뉴(수정·공유·삭제), 휴지통은 [복구]. 성공하면 두 목록만 다시 받는다.
// FEAT-010: 썸네일·표시 제목·도메인·태그. LINK-01 시안: 목록형은 한 판 안에 줄을 나누고, 카드형은 썸네일이 위에 오는 격자.
// FEAT-011: 썸네일 안 체크박스(selection이 있을 때). LINK-03(2026-12-01): "수정"·"제목 넣기"는 수정 모달을 연다
// (이미지 바꾸기도 모달 안으로 옮겼다). 어느 링크를 여는지는 부모가 갖는다(주소 ?edit=)
export function BookmarkList({
  status,
  view = "list",
  selection,
  filter = {},
  emptyMessage,
  emptyContent,
  editId: editIdProp,
  onEditChange,
  bare = false,
  onAddToBucket,
}: {
  status: BookmarkStatus;
  view?: ListView;
  selection?: ListSelection;
  // FEAT-008 AC-11. 내 링크 칩 줄에서 고른 카테고리·미분류
  filter?: BookmarkFilter;
  // 거른 목록이 비었을 때의 문구(없으면 기본 문구)
  emptyMessage?: string;
  emptyContent?: React.ReactNode;
  // 수정 모달로 연 링크(부모가 주소와 맞춘다). 없으면 이 목록이 스스로 갖는다
  editId?: string | null;
  onEditChange?: (id: string | null) => void;
  // 바깥이 이미 흰 카드일 때(내 링크 목록 묶음, 2026-12-04): 목록형의 테두리·면을 그리지 않는다
  bare?: boolean;
  // FEAT-016 AC-10. ⋯ 메뉴 "버킷에 추가"(내 링크에서만)
  onAddToBucket?: (id: string) => void;
}) {
  const pages = useBookmarkPages(status, filter);
  const remove = useBookmarksControllerRemove();
  const restore = useBookmarksControllerRestore();
  const invalidate = useInvalidateBookmarkLists();
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookmarkResponse | null>(
    null,
  );
  const [ownEditId, setOwnEditId] = useState<string | null>(null);
  // 공유로 주소를 복사했을 때 잠깐 띄우는 알림(PC)
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function share(url: string, title: string) {
    const result = await shareLink(url, title);
    if (result === "copied") setNotice("링크를 복사했어요.");
    else if (result === "failed")
      setActionError("링크를 복사하지 못했어요. 다시 시도해 주세요.");
  }
  const editId = editIdProp !== undefined ? editIdProp : ownEditId;
  const setEditId = onEditChange ?? setOwnEditId;
  const active = status === "active";

  async function act(id: string) {
    setActionError(null);
    setPendingId(id);
    const r = active
      ? await submit(
          () => remove.mutateAsync({ id }),
          (res) => res.status === 204,
        )
      : await submit(
          () => restore.mutateAsync({ id }),
          (res) => res.status === 200,
        );
    setPendingId(null);
    if (r.ok) await invalidate();
    else setActionError(r.message);
  }

  async function finishEdit(id: string, saved: boolean) {
    setEditId(null);
    // 수정을 마치면 그 링크의 ⋯ 버튼으로 포커스를 돌린다
    requestAnimationFrame(() => document.getElementById(menuId(id))?.focus());
    if (saved) await invalidate();
  }

  if (pages.isPending) return <Notice>불러오는 중이에요…</Notice>;
  if (pages.isError) {
    return (
      <FormError
        id={ERROR_ID}
        message={
          pages.error instanceof ServerMessageError
            ? pages.error.message
            : NETWORK_ERROR_MESSAGE
        }
      />
    );
  }

  const items = pages.data.pages.flatMap((p) => p.items);
  // 휴지통의 링크·불러오지 않은(없는·남의) 링크는 모달을 열지 않는다
  const editing = active ? items.find((b) => b.id === editId) : undefined;

  function action(b: BookmarkResponse) {
    const { url } = b;
    return active ? (
      // FEAT-015: ★은 메뉴 밖에서 한 번에 켜고 끈다. ⋯ 메뉴 = 수정 · 공유 | 삭제
      <div className="flex shrink-0 items-center">
        <FavoriteButton
          id={b.id}
          label={b.displayTitle}
          favorite={b.favorite}
          onError={setActionError}
        />
        <RowMenu
          label={b.displayTitle}
          triggerId={menuId(b.id)}
          disabled={pendingId === b.id}
          onEdit={() => setEditId(b.id)}
          onAddToBucket={onAddToBucket ? () => onAddToBucket(b.id) : undefined}
          // 메모·이미지는 보낼 주소가 없다
          onShare={url ? () => void share(url, b.displayTitle) : undefined}
          onDelete={() => setDeleteTarget(b)}
        />
      </div>
    ) : (
      <button
        type="button"
        onClick={() => act(b.id)}
        disabled={pendingId === b.id}
        aria-label={`복구: ${b.displayTitle}`}
        className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:focus-ring disabled:opacity-50"
      >
        복구
      </button>
    );
  }

  function thumb(b: BookmarkResponse) {
    return (
      <BookmarkThumb
        {...thumbProps(b)}
        variant={view === "list" ? "row" : "card"}
        select={
          active && selection
            ? {
                checked: selection.selected.includes(b.id),
                onChange: (checked) => selection.onToggle(b.id, checked),
                label: `선택: ${b.displayTitle}`,
                always: selection.always,
              }
            : undefined
        }
      />
    );
  }

  function text(b: BookmarkResponse) {
    return (
      <LinkText
        bookmark={b}
        onOpen={active ? () => setEditId(b.id) : undefined}
        bucketLimit={view === "list" ? 2 : 1}
        onAddTitle={
          active && b.titleSource === "site" ? () => setEditId(b.id) : undefined
        }
      />
    );
  }

  return (
    // 칩을 바꿔 새 목록을 받는 동안: 이전 목록을 흐리게 두고 바쁨으로 알린다(높이가 그대로라 흔들리지 않는다)
    <div
      aria-busy={pages.isPlaceholderData || undefined}
      className={`flex flex-col gap-3 transition-opacity ${pages.isPlaceholderData ? "opacity-60" : ""}`}
    >
      <FormError message={actionError} id={ERROR_ID} />
      {items.length === 0 ? (
        (emptyContent ?? <Notice>{emptyMessage ?? EMPTY[status]}</Notice>)
      ) : view === "list" ? (
        <ul
          className={
            bare
              ? "-mx-1 divide-y divide-border-subtle"
              : "divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface"
          }
        >
          {items.map((b) => (
            <li
              key={b.id}
              className="flex items-center gap-4 px-3 py-3 md:gap-5 md:px-4"
            >
              {thumb(b)}
              {text(b)}
              {action(b)}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {items.map((b) => (
            <li
              key={b.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface"
            >
              {thumb(b)}
              <div className="flex items-start gap-1 p-3 pr-1 md:p-4 md:pr-2">
                {text(b)}
                {action(b)}
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages.hasNextPage && (
        <button
          type="button"
          onClick={() => pages.fetchNextPage()}
          disabled={pages.isFetchingNextPage}
          className="inline-flex min-h-11 items-center self-center rounded-full border border-border px-5 text-sm font-medium hover:bg-muted focus-visible:focus-ring disabled:opacity-50"
        >
          더 보기
        </button>
      )}
      {editing && (
        <LinkEditModal
          // 다른 링크를 열면 모달 상태를 새로 시작한다
          key={editing.id}
          bookmark={editing}
          onClose={(saved) => void finishEdit(editing.id, saved)}
        />
      )}
      {deleteTarget && (
        <ConfirmDialog
          title={`${withEul(KIND_LABEL[deleteTarget.kind])} 삭제할까요?`}
          description={`‘${deleteTarget.displayTitle}’ ${withEul(KIND_LABEL[deleteTarget.kind])} 휴지통으로 옮겨요. 휴지통에서 복구할 수 있어요.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => act(deleteTarget.id)}
        />
      )}
      {/* 알림 자리는 늘 두어 스크린 리더가 바뀐 글을 읽게 한다 */}
      <p
        role="status"
        className="pointer-events-none fixed bottom-6 left-1/2 z-30 -translate-x-1/2"
      >
        {notice && (
          <span className="inline-flex rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_8px_24px_var(--shadow-soft)]">
            {notice}
          </span>
        )}
      </p>
    </div>
  );
}

function LinkText({
  bookmark: b,
  onOpen,
  bucketLimit,
  onAddTitle,
}: {
  bookmark: BookmarkResponse;
  // 메모·이미지 제목을 누르면 수정 모달(FEAT-014 AC-07). 휴지통에서는 없다
  onOpen?: () => void;
  // FEAT-016 AC-11. 버킷 알약을 몇 개까지 보일지(PC 목록형 2개, 카드형 1개, 모바일은 늘 1개)
  bucketLimit: number;
  // 제목을 못 받아 사이트 이름으로 보이는 링크(FEAT-011 AC-04)
  onAddTitle?: () => void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex min-w-0 items-baseline gap-2">
        <EntryLink
          bookmark={b}
          onOpen={onOpen}
          className="block max-w-2xl min-w-0 truncate text-base font-bold hover:underline focus-visible:focus-ring"
        >
          {b.displayTitle}
        </EntryLink>
        {onAddTitle && (
          <button
            type="button"
            onClick={onAddTitle}
            aria-label={`제목 넣기: ${b.displayTitle}`}
            className="shrink-0 rounded-md text-[13px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:focus-ring"
          >
            제목 넣기
          </button>
        )}
      </div>
      <p className="truncate text-sm text-muted-foreground">
        {entrySubtitle(b)}
      </p>
      {/* 분류 줄(2026-11-22): 카테고리 → 버킷 → 태그 순. 모양으로 종류를 구분한다(카테고리 폴더 + 테두리,
          버킷 버킷 아이콘 + 진한 테두리, 태그 회색 #). 미분류면 카테고리 칩을 그리지 않고, 모두 없으면 줄을 그리지 않는다 */}
      {(b.category || b.buckets.length > 0 || b.tags.length > 0) && (
        <ul
          aria-label="분류"
          className="mt-1.5 flex flex-wrap items-center gap-1.5"
        >
          {b.category && (
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle px-2.5 py-1 text-caption font-medium text-foreground">
              <LinkIcon name="folder" size={13} />
              {b.category.name}
            </li>
          )}
          {b.buckets.map((bucket, i) => (
            <li
              key={bucket.id}
              // 모바일은 1개, PC는 bucketLimit개까지 보이고 나머지는 +N
              className={
                i >= bucketLimit ? "hidden" : i >= 1 ? "hidden md:block" : ""
              }
            >
              <Link
                href={`/buckets/${bucket.id}`}
                aria-label={`버킷: ${bucket.title}`}
                className="inline-flex max-w-44 items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-caption font-medium text-foreground hover:bg-muted focus-visible:focus-ring"
              >
                <LinkIcon name="bucket" size={13} />
                <span className="truncate">{bucket.title}</span>
              </Link>
            </li>
          ))}
          {b.buckets.length > 1 && (
            <li
              aria-label={`버킷 ${b.buckets.length}개`}
              className={`rounded-full border border-border px-2 py-1 text-caption font-medium text-muted-foreground ${
                b.buckets.length > bucketLimit ? "" : "md:hidden"
              }`}
            >
              <span className="md:hidden">+{b.buckets.length - 1}</span>
              <span className="hidden md:inline">
                +{b.buckets.length - bucketLimit}
              </span>
            </li>
          )}
          {b.tags.map((t) => (
            <li
              key={t.id}
              className="rounded-full bg-muted px-3 py-1 text-caption font-medium"
            >
              #{t.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function menuId(id: string) {
  return `row-menu-${id}`;
}
