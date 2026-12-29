"use client";

import {
  type PublicationListItemResponse,
  type PublicationResponse,
  bucketPublicationControllerSet,
  bucketsControllerUpdate,
  getBookmarksControllerListQueryKey,
  getBucketsControllerListQueryKey,
  getPublicationsControllerListQueryKey,
  publicationsControllerList,
} from "@keepio/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ServerMessageError } from "@/features/bookmarks";
import { submit } from "@/shared/lib/server-message";

export type PublicationLayout = PublicationResponse["layout"];

// 공유 창이 버킷에서 쓰는 값
export type SharedBucket = {
  id: string;
  title: string;
  description: string | null;
  coverArt: number | null;
};
export type BucketInfoInput = {
  title?: string;
  description?: string;
  coverArt?: number | null;
};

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
    input: { active: boolean; showNotes: boolean; layout: PublicationLayout },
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

// FEAT-020 AC-02·04. 공유 관리에서 버킷의 이름·상세정보·표지를 고친다. 실패하면 서버 문구, 성공하면 null.
// buckets가 이 feature를 쓰므로 그쪽 훅을 가져올 수 없다. 다시 받는 키는 useInvalidateBuckets와 같아야 한다
export function useUpdateSharedBucket() {
  const queryClient = useQueryClient();
  return async (id: string, input: BucketInfoInput): Promise<string | null> => {
    const r = await submit(
      () => bucketsControllerUpdate(id, input),
      (res) => res.status === 200,
    );
    if (!r.ok) return r.message;
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: getPublicationsControllerListQueryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: getBucketsControllerListQueryKey(),
      }),
      queryClient.invalidateQueries({
        predicate: (query) =>
          typeof query.queryKey[0] === "string" &&
          query.queryKey[0].startsWith("/api/buckets/"),
      }),
      // 이름이 바뀌면 링크 줄의 버킷 알약도 바뀐다
      input.title === undefined
        ? null
        : queryClient.invalidateQueries({
            queryKey: getBookmarksControllerListQueryKey(),
          }),
    ]);
    return null;
  };
}

export type { PublicationListItemResponse, PublicationResponse };
