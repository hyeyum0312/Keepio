"use client";

import { useBookmarksControllerEmptyTrash } from "@keepio/api-client";
import { useState } from "react";
import { submit } from "@/shared/lib/server-message";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { useToast } from "@/shared/ui/Toast";
import {
  useBookmarkPages,
  useInvalidateBookmarkLists,
} from "../model/useBookmarkPages";

// FEAT-002 AC-15, ADR-022. 휴지통 제목 오른쪽 [휴지통 비우기]. 되돌릴 수 없어 확인 모달을 거친다(포커스는 [취소]).
// 비었는지는 휴지통 목록과 같은 쿼리 키로 본다(추가 요청 없음). 불러오는 중·비어 있음·요청 중이면 비활성
export function EmptyTrashButton() {
  const trash = useBookmarkPages("deleted");
  const empty = useBookmarksControllerEmptyTrash();
  const invalidate = useInvalidateBookmarkLists();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const hasItems = !!trash.data?.pages.some((p) => p.items.length > 0);

  async function run() {
    const r = await submit(
      () => empty.mutateAsync(),
      (res) => res.status === 200,
    );
    if (!r.ok) {
      toast(r.message, "error");
      return;
    }
    await invalidate();
    toast("휴지통을 비웠어요.");
  }

  return (
    <>
      <button
        type="button"
        disabled={!hasItems || empty.isPending}
        onClick={() => setConfirming(true)}
        className="min-h-11 rounded-xl px-3 text-sm font-semibold text-destructive hover:bg-muted focus-visible:focus-ring disabled:text-muted-foreground disabled:hover:bg-transparent"
      >
        휴지통 비우기
      </button>
      {confirming && (
        <ConfirmDialog
          title="휴지통을 비울까요?"
          description="휴지통의 링크를 모두 영구 삭제해요. 되돌릴 수 없어요."
          confirmLabel="휴지통 비우기"
          busyLabel="비우는 중…"
          onCancel={() => setConfirming(false)}
          onConfirm={run}
        />
      )}
    </>
  );
}
