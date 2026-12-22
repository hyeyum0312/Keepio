"use client";

import {
  type BucketItemResponse,
  type BucketResponse,
  type BucketsControllerListItemsSort,
  type BucketsControllerListSort,
  bucketItemsControllerAdd,
  bucketsControllerCreate,
  bucketsControllerGet,
  bucketsControllerList,
  bucketsControllerListItems,
  bucketsControllerRemove,
  bucketsControllerRemoveItems,
  bucketsControllerReorder,
  bucketsControllerSetNote,
  bucketsControllerUpdate,
  getBookmarksControllerListQueryKey,
  getBucketsControllerGetQueryKey,
  getBucketsControllerListItemsQueryKey,
  getBucketsControllerListQueryKey,
  getPublicationsControllerListQueryKey,
} from "@keepio/api-client";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ServerMessageError } from "@/features/bookmarks";
import { submit } from "@/shared/lib/server-message";

export type BucketSort = BucketsControllerListSort;
export type BucketItemSort = BucketsControllerListItemsSort;

// 요청 결과. 실패 문구는 서버 message 그대로(ADR-009)
export type Result<T = void> =
  { ok: true; value: T } | { ok: false; message: string; code?: string };

function fail(r: { message: string; res?: { data: unknown } }): {
  ok: false;
  message: string;
  code?: string;
} {
  const code = (r.res?.data as { code?: unknown } | undefined)?.code;
  return {
    ok: false,
    message: r.message,
    code: typeof code === "string" ? code : undefined,
  };
}

// FEAT-016 AC-02·10. 버킷 목록(정렬·개수는 서버). bookmarkIds를 주면 버킷마다 containsCount가 붙는다.
// 키: 생성 키(정렬·링크 ID 포함). 넣기·빼기·순서·메모·수정 뒤 useInvalidateBuckets가 무효화한다
export function useBucketList(
  sort: BucketSort = "updated",
  bookmarkIds?: string[],
) {
  const params = {
    sort,
    ...(bookmarkIds ? { bookmarkIds: bookmarkIds.join(",") } : {}),
  };
  return useQuery({
    queryKey: getBucketsControllerListQueryKey(params),
    queryFn: async ({ signal }) => {
      const res = await bucketsControllerList(params, { signal });
      if (res.status !== 200) throw new ServerMessageError(res.data.message);
      return res.data.items;
    },
    // 정렬을 바꾸는 동안 이전 목록을 그대로 둔다(화면이 흔들리지 않게)
    placeholderData: keepPreviousData,
  });
}

// AC-12. 버킷 하나
export function useBucket(id: string) {
  return useQuery({
    queryKey: getBucketsControllerGetQueryKey(id),
    queryFn: async ({ signal }) => {
      const res = await bucketsControllerGet(id, { signal });
      if (res.status !== 200) throw new ServerMessageError(res.data.message);
      return res.data;
    },
  });
}

// AC-12·13. 버킷 안 링크(페이지 없이 전부, 최대 500). 정렬·검색은 서버
export function useBucketItems(id: string, sort: BucketItemSort, q = "") {
  const params = { sort, ...(q.trim() ? { q: q.trim() } : {}) };
  return useQuery({
    queryKey: getBucketsControllerListItemsQueryKey(id, params),
    queryFn: async ({ signal }) => {
      const res = await bucketsControllerListItems(id, params, { signal });
      if (res.status !== 200) throw new ServerMessageError(res.data.message);
      return res.data.items;
    },
    placeholderData: keepPreviousData,
  });
}

// 버킷이 바뀌면 버킷 목록·그 버킷·그 버킷의 링크, 그리고 링크 목록(버킷 알약)을 다시 받는다
export function useInvalidateBuckets() {
  const queryClient = useQueryClient();
  return (options: { links?: boolean } = {}) =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: getBucketsControllerListQueryKey(),
      }),
      // 공유한 페이지 목록에도 이름·표지·링크 수가 보인다(FEAT-018)
      queryClient.invalidateQueries({
        queryKey: getPublicationsControllerListQueryKey(),
      }),
      // 버킷 하나·버킷 안 링크 키는 모두 /api/buckets/:id… 로 시작한다
      queryClient.invalidateQueries({
        predicate: (query) =>
          typeof query.queryKey[0] === "string" &&
          query.queryKey[0].startsWith("/api/buckets/"),
      }),
      options.links
        ? queryClient.invalidateQueries({
            queryKey: getBookmarksControllerListQueryKey(),
          })
        : null,
    ]);
}

export function useBucketActions() {
  const invalidate = useInvalidateBuckets();

  return {
    invalidate,

    // AC-03
    async create(input: {
      title: string;
      description: string;
    }): Promise<Result<BucketResponse>> {
      const r = await submit(
        () =>
          bucketsControllerCreate({
            title: input.title,
            description: input.description,
          }),
        (res) => res.status === 201,
      );
      if (!r.ok) return fail(r);
      await invalidate();
      return { ok: true, value: r.res.data as BucketResponse };
    },

    // AC-04
    async update(
      id: string,
      data: { title?: string; description?: string; coverArt?: number | null },
    ): Promise<Result> {
      const r = await submit(
        () => bucketsControllerUpdate(id, data),
        (res) => res.status === 200,
      );
      if (!r.ok) return fail(r);
      // 이름이 바뀌면 링크 줄의 버킷 알약도 바뀐다
      await invalidate({ links: data.title !== undefined });
      return { ok: true, value: undefined };
    },

    // AC-05
    async remove(id: string): Promise<Result> {
      const r = await submit(
        () => bucketsControllerRemove(id),
        (res) => res.status === 204,
      );
      if (!r.ok) return fail(r);
      await invalidate({ links: true });
      return { ok: true, value: undefined };
    },

    // AC-07. 여러 버킷에 넣는다. 결과는 버킷마다 넣은 수
    async add(
      bucketIds: string[],
      bookmarkIds: string[],
    ): Promise<Result<{ bucketId: string; addedCount: number }[]>> {
      const r = await submit(
        () => bucketItemsControllerAdd({ bucketIds, bookmarkIds }),
        (res) => res.status === 200,
      );
      if (!r.ok) return fail(r);
      await invalidate({ links: true });
      const data = r.res.data as {
        results: { bucketId: string; addedCount: number }[];
      };
      return { ok: true, value: data.results };
    },

    // AC-09
    async removeItems(id: string, bookmarkIds: string[]): Promise<Result> {
      const r = await submit(
        () => bucketsControllerRemoveItems(id, { bookmarkIds }),
        (res) => res.status === 200,
      );
      if (!r.ok) return fail(r);
      await invalidate({ links: true });
      return { ok: true, value: undefined };
    },

    // AC-14. 보이는 링크 전부의 새 순서. 성공·실패 모두 다시 받아 서버 순서로 맞춘다
    async reorder(id: string, bookmarkIds: string[]): Promise<Result> {
      const r = await submit(
        () => bucketsControllerReorder(id, { bookmarkIds }),
        (res) => res.status === 204,
      );
      await invalidate();
      return r.ok ? { ok: true, value: undefined } : fail(r);
    },

    // AC-15
    async setNote(
      id: string,
      bookmarkId: string,
      note: string,
    ): Promise<Result<string | null>> {
      const r = await submit(
        () => bucketsControllerSetNote(id, bookmarkId, { note }),
        (res) => res.status === 200,
      );
      if (!r.ok) return fail(r);
      await invalidate();
      return {
        ok: true,
        value: (r.res.data as { note: string | null }).note,
      };
    },
  };
}

export type { BucketItemResponse, BucketResponse };
