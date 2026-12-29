"use client";

import {
  aiOrganizeControllerSuggest,
  type CategoryChoiceDto,
  getAiOrganizeControllerStatusQueryKey,
  useAiOrganizeControllerApply,
  useAiOrganizeControllerStatus,
  useAiOrganizeControllerUndo,
} from "@keepio/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useInvalidateBookmarkLists } from "@/features/bookmarks";
import { submit } from "@/shared/lib/server-message";

// 기능이 켜져 있는지와 오늘 남은 횟수. 받지 못하면 꺼진 것으로 본다(버튼을 그리지 않는다)
export function useAiStatus() {
  const { data } = useAiOrganizeControllerStatus();
  return data?.status === 200 && data.data.enabled ? data.data : null;
}

// FEAT-021. 제안은 화면이 들고만 있고 캐시하지 않는다(다시 누르면 새로 받는다)
export function useAiOrganizeActions() {
  const queryClient = useQueryClient();
  const invalidateLists = useInvalidateBookmarkLists();
  const apply = useAiOrganizeControllerApply();
  const undo = useAiOrganizeControllerUndo();

  return {
    // 성공·실패 모두 남은 횟수가 달라질 수 있다
    async suggest(signal: AbortSignal) {
      const r = await submit(
        () => aiOrganizeControllerSuggest({ signal }),
        (res) => res.status === 200,
      );
      if (!signal.aborted) {
        void queryClient.invalidateQueries({
          queryKey: getAiOrganizeControllerStatusQueryKey(),
        });
      }
      return r.ok && r.res.status === 200
        ? { ok: true as const, value: r.res.data }
        : { ok: false as const, message: r.ok ? "" : r.message };
    },
    async apply(items: CategoryChoiceDto[]) {
      const r = await submit(
        () => apply.mutateAsync({ data: { items } }),
        (res) => res.status === 200,
      );
      if (r.ok) await invalidateLists();
      return r.ok && r.res.status === 200
        ? { ok: true as const, applied: r.res.data.applied }
        : { ok: false as const, message: r.ok ? "" : r.message };
    },
    async undo(items: CategoryChoiceDto[]) {
      const r = await submit(
        () => undo.mutateAsync({ data: { items } }),
        (res) => res.status === 200,
      );
      await invalidateLists();
      return r.ok ? null : r.message;
    },
  };
}
