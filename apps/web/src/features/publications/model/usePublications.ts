"use client";

import {
  type PublicationListItemResponse,
  type PublicationResponse,
  bucketPublicationControllerSet,
  getBucketsControllerListQueryKey,
  getPublicationsControllerListQueryKey,
  publicationsControllerList,
} from "@keepio/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ServerMessageError } from "@/features/bookmarks";
import { submit } from "@/shared/lib/server-message";

// FEAT-018 AC-16. 공유 중인 페이지(페이지 없이 전부). 공유를 켜고 끄거나 버킷이 바뀌면 무효화한다
export function usePublicationList() {
  return useQuery({
    queryKey: getPublicationsControllerListQueryKey(),
    queryFn: async ({ signal }) => {
      const res = await publicationsControllerList({ signal });
      if (res.status !== 200) throw new ServerMessageError(res.data.message);
      return res.data.items;
    },
  });
}

// AC-01~04. 켜기·끄기·메모 공개. 버킷 응답에 공유 상태가 들어 있어 버킷도 다시 받는다
export function useSetPublication() {
  const queryClient = useQueryClient();
  return async (
    bucketId: string,
    input: { active: boolean; showNotes: boolean },
  ): Promise<
    { ok: true; value: PublicationResponse } | { ok: false; message: string }
  > => {
    const r = await submit(
      () => bucketPublicationControllerSet(bucketId, input),
      (res) => res.status === 200,
    );
    if (!r.ok) return { ok: false, message: r.message };
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: getPublicationsControllerListQueryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: getBucketsControllerListQueryKey(),
      }),
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === `/api/buckets/${bucketId}`,
      }),
    ]);
    return { ok: true, value: r.res.data as PublicationResponse };
  };
}

export type { PublicationListItemResponse, PublicationResponse };
