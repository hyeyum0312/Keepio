"use client";

import { useBookmarksControllerUpdate } from "@keepio/api-client";
import { submit } from "@/shared/lib/server-message";
import { useInvalidateBookmarkLists } from "./useBookmarkPages";

export type RenameResult = { ok: true } | { ok: false; message: string };

// 링크 제목만 바꾼다(PATCH { title }, FEAT-011). 비우면 사용자 제목을 지워 페이지 제목 → 사이트 이름으로 돌아간다.
// 길이(500자) 판정과 문구는 서버가 한다(ADR-009). 성공하면 링크 목록을 다시 받는다
export function useRenameBookmark() {
  const update = useBookmarksControllerUpdate();
  const invalidate = useInvalidateBookmarkLists();
  return async (id: string, title: string): Promise<RenameResult> => {
    const trimmed = title.trim();
    const r = await submit(
      () => update.mutateAsync({ id, data: { title: trimmed || null } }),
      (res) => res.status === 200,
    );
    if (!r.ok) return { ok: false, message: r.message };
    await invalidate();
    return { ok: true };
  };
}
