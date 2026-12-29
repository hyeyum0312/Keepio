"use client";

import { apiUrl } from "@keepio/api-client";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  entrySubtitle,
  FavoriteLinks,
  LinkEditModal,
  SaveLinkCard,
  ServerMessageError,
  useBookmarkPages,
  useInvalidateBookmarkLists,
  useRenameBookmark,
} from "@/features/bookmarks";
import {
  useApplyCategory,
  useCategories,
  useCreateCategoryAndApply,
  useSetCategoryPinned,
} from "@/features/categories";
import { AiOrganize } from "@/features/ai-organize";
import { NewBucket, useBucketList } from "@/features/buckets";
import {
  displayAddress,
  pageAddress,
  usePublicationList,
} from "@/features/publications";
import { DEFAULT_BUCKET_ART } from "@/shared/lib/bucket-art";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { FormError, Notice } from "@/shared/ui/FormParts";
import {
  SAMPLE_BUCKETS,
  SAMPLE_PAGES,
  SAMPLE_TRIAGE,
} from "../lib/sample-data";
import { useTriageQueue } from "../model/useTriageQueue";
import { HomeView } from "./HomeView";
import { MobileAddLink } from "./MobileAddLink";
import { type TriageLink, TriageRow } from "./TriageRow";

const MOBILE_QUERY = "(max-width: 767px)";
// 홈 버킷 섹션에 보이는 버킷 수(나머지는 "전체 보기")
const HOME_BUCKETS = 3;
// 공유용 링크 섹션에 보이는 수(FEAT-018 AC-18)
const HOME_PAGES = 3;
// 이번 방문에 남은 링크가 이 수 이하가 되면 다음 페이지(서버 기본 20개)를 받아 둔다.
// 한 번에 한 페이지, 받는 중이거나 직전 요청이 실패했으면 다시 부르지 않는다(실패하면 [다시 시도]로만)
const PREFETCH_AT = 3;

function subscribeWidth(onChange: () => void) {
  const media = window.matchMedia?.(MOBILE_QUERY);
  media?.addEventListener?.("change", onChange);
  return () => media?.removeEventListener?.("change", onChange);
}

function isMobile() {
  return !!window.matchMedia?.(MOBILE_QUERY).matches;
}

// 실제 홈. "최근 추가한 링크"는 최근에 저장한 링크를 한 장씩 보여 주고 카테고리를 정하게 한다(2026-11-21, 옛 "정리할 링크").
// 카테고리를 정한 링크도 목록에 남고, 고르기에 그 카테고리가 골라진 채로 보인다(D-19).
// 공유용 링크는 공유 중인 버킷이 있을 때만 그린다(FEAT-018 AC-18).
// 링크가 하나도 없으면 예시(최근 추가한 링크 1장·버킷 3개·공유용 링크 2개)로 채우고, 첫 링크를 저장하면 예시는 사라진다.
// 링크 저장: PC는 맨 위 저장 카드, 모바일은 + 버튼과 시트. 사이드바 "링크 추가"(/?save=1)는 모바일이면 시트를 연 채로 시작한다.
// 저장·복구하면 최근 추가한 링크 줄을 바로 그 링크로 바꾼다(카테고리를 골라 저장했어도, FEAT-009 AC-13)
export function Home({ openSave = false }: { openSave?: boolean }) {
  const pages = useBookmarkPages("active");
  // FEAT-015 AC-05. 홈 즐겨찾기(첫 페이지만 쓴다)
  const favorites = useBookmarkPages("active", { favorite: true });
  const favoriteItems = favorites.data?.pages[0]?.items ?? [];
  const categories = useCategories();
  // FEAT-016 AC-25. 최근 업데이트 버킷 3개 + "+ 새 버킷"(목록 화면과 같은 키라 다시 받지 않는다)
  const bucketList = useBucketList("updated");
  const sharedPages = usePublicationList();
  const createAndApply = useCreateCategoryAndApply();
  const applyCategory = useApplyCategory();
  const setPinned = useSetCategoryPinned();
  const rename = useRenameBookmark();
  // 화면 폭은 브라우저에서만 안다(서버 렌더에서는 PC로 본다)
  const mobile = useSyncExternalStore(subscribeWidth, isMobile, () => false);
  // 사용자가 열고 닫기 전에는 /?save=1 + 모바일이면 열린 채로 시작한다
  const [sheet, setSheet] = useState<boolean | null>(null);
  const sheetOpen = sheet ?? (openSave && mobile);
  const loaded = pages.data?.pages.flatMap((p) => p.items) ?? [];
  // 최근 추가한 메모·이미지를 눌러 연 수정 모달(FEAT-014 AC-07)
  const invalidate = useInvalidateBookmarkLists();
  const [organizeRound, setOrganizeRound] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = loaded.find((b) => b.id === openId);
  const items: TriageLink[] = loaded.map((b) => ({
    id: b.id,
    url: b.url,
    memo: b.bodyPreview,
    meta: b.kind === "link" ? undefined : entrySubtitle(b),
    title: b.title,
    displayTitle: b.displayTitle,
    thumbnailUrl:
      b.thumbnail.status === "ready" && b.thumbnail.url
        ? apiUrl(b.thumbnail.url)
        : null,
    thumbnailFallbackUrl: b.thumbnail.sourceUrl,
    faviconUrl: b.faviconUrl,
    categoryId: b.categoryId,
    tags: b.tags,
  }));
  // 미분류를 먼저 보여 준다(2026-11-22 사용자 요청). 같은 묶음 안에서는 서버가 준 순서(최근 저장 순)를 지킨다
  const ordered = [
    ...items.filter((i) => !i.categoryId),
    ...items.filter((i) => i.categoryId),
  ];
  const queue = useTriageQueue(ordered);
  // 첫 페이지 뒤의 링크도 이어서 정리한다. 미분류 먼저 순서는 받은 범위 안에서만 맞다(서버 정렬은 OPEN-QUESTIONS)
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = pages;
  const nearEnd = pages.isSuccess && queue.remaining <= PREFETCH_AT;
  // 보여 줄 링크가 없는데 불러오는 중이거나 실패했으면 섹션을 숨기지 않고 상태를 보여 준다
  const triageBusy =
    pages.isPending ||
    pages.isError ||
    isFetchingNextPage ||
    isFetchNextPageError;
  useEffect(() => {
    if (nearEnd && hasNextPage && !isFetchingNextPage && !isFetchNextPageError)
      void fetchNextPage();
  }, [
    nearEnd,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  ]);
  // 2026-12-04(FEAT-009 AC-17): 아직 정리할(미분류) 링크가 남아 있으면 제목은 "정리할 링크"이고 개수도 미분류만 센다.
  // 미분류를 다 정리하거나 건너뛰면 "최근 추가한 링크"로 바뀌고 남은 링크 전체를 센다. 미분류가 앞에 오므로 정리할 링크가 먼저 보인다
  const unsorted = queue.remainingItems.filter((i) => !i.categoryId).length;
  const sorting = unsorted > 0;
  // 모든 페이지를 받았을 때만 개수를 보여 준다(일부로 세지 않는다)
  const exactCount =
    pages.data && !pages.hasNextPage
      ? sorting
        ? unsorted
        : queue.remaining
      : undefined;
  const showSample =
    pages.data !== undefined && !pages.hasNextPage && items.length === 0;

  return (
    <>
      <HomeView
        sample={showSample}
        favorites={
          favoriteItems.length > 0 ? (
            <FavoriteLinks
              items={favoriteItems}
              // 최근 추가한 링크 옆(좁은 칸)에 놓이면 세로 목록(FEAT-009 AC-14)
              layout={queue.current ? "list" : "cards"}
            />
          ) : undefined
        }
        favoriteCount={categories.data?.favoriteCount}
        // 시트가 열린 동안에는 같은 폼이 두 개가 되지 않게 PC 카드를 뺀다(시트는 모바일에서만 열린다)
        savePanel={
          sheetOpen ? undefined : <SaveLinkCard onSaved={queue.show} />
        }
        mobileAdd={
          <MobileAddLink
            open={sheetOpen}
            onOpenChange={setSheet}
            tip={showSample}
            onSaved={queue.show}
          />
        }
        triage={
          showSample ? (
            <TriageRow link={SAMPLE_TRIAGE} createCategory onSkip={() => {}} />
          ) : queue.current ? (
            <TriageRow
              // 링크가 바뀌거나 AI로 한꺼번에 정리하면 줄 상태(고른 카테고리·만들기 입력)를 새로 시작한다
              key={`${queue.current.id}-${organizeRound}`}
              createCategory
              link={queue.current}
              categories={categories.data?.items ?? []}
              categoriesStatus={categories.status}
              onRetryCategories={() => void categories.refetch()}
              onCreate={(name) => createAndApply(queue.current!.id, name)}
              onPin={(categoryId, pinned) => void setPinned(categoryId, pinned)}
              // 저장이 끝난 뒤에만 다음 링크로 넘긴다. 실패하면 이 링크에 남아 서버 문구를 보여 준다
              onSave={async (categoryId) => {
                const id = queue.current!.id;
                const message = await applyCategory(id, categoryId);
                if (!message) queue.skip(id);
                return message;
              }}
              onSkip={() => queue.skip(queue.current!.id)}
              onOpen={() => setOpenId(queue.current!.id)}
              onRename={(title) => rename(queue.current!.id, title)}
              // 다 정리한 뒤(최근 추가한 링크): 카테고리는 칩, 바꾸기는 ⋯ 메뉴(FEAT-009 AC-18)
              mode={sorting ? "sort" : "recent"}
              onChangeCategory={(categoryId) =>
                applyCategory(queue.current!.id, categoryId)
              }
            />
          ) : triageBusy ? (
            <TriageStatus pages={pages} />
          ) : null
        }
        triageAction={
          sorting ? (
            <AiOrganize
              onChanged={(ids) => {
                queue.release(ids);
                setOrganizeRound((n) => n + 1);
              }}
            />
          ) : undefined
        }
        triageCount={exactCount}
        triageTitle={
          !showSample && sorting ? "정리할 링크" : "최근 추가한 링크"
        }
        buckets={
          showSample
            ? SAMPLE_BUCKETS
            : (bucketList.data ?? []).slice(0, HOME_BUCKETS).map((b) => ({
                id: b.id,
                name: b.title,
                description: b.description ?? undefined,
                art:
                  b.coverArt === null
                    ? undefined
                    : DEFAULT_BUCKET_ART[b.coverArt],
                href: `/buckets/${b.id}`,
              }))
        }
        bucketCount={bucketList.data?.length}
        bucketAction={
          showSample || !bucketList.data ? undefined : (
            <NewBucket className="flex aspect-[16/10] w-full items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-border text-sm font-semibold text-foreground/85 hover:bg-surface focus-visible:focus-ring">
              + {bucketList.data.length === 0 ? "첫 버킷 만들기" : "새 버킷"}
            </NewBucket>
          )
        }
        pages={
          showSample
            ? SAMPLE_PAGES
            : (sharedPages.data ?? []).slice(0, HOME_PAGES).map((p) => {
                const address = pageAddress(p.publication.slug);
                return {
                  id: p.id,
                  title: p.title,
                  url: displayAddress(address),
                  isPublic: true,
                  href: `/buckets/${p.id}`,
                  copyAddress: address,
                };
              })
        }
        pageCount={sharedPages.data?.length}
        pagesHref={showSample ? undefined : "/publications"}
      />
      {opened && (
        <LinkEditModal
          key={opened.id}
          bookmark={opened}
          onClose={(saved) => {
            setOpenId(null);
            if (saved) void invalidate();
          }}
        />
      )}
    </>
  );
}

// 보여 줄 링크가 없을 때의 상태. 처음 불러오는 중·조회 실패·다음 페이지를 받는 중·받지 못함을
// "정리할 링크가 없음"(섹션 숨김)과 구분한다
function TriageStatus({
  pages,
}: {
  pages: ReturnType<typeof useBookmarkPages>;
}) {
  const message = (error: unknown) =>
    error instanceof ServerMessageError ? error.message : NETWORK_ERROR_MESSAGE;
  if (pages.isPending || pages.isFetchingNextPage)
    return <Notice>링크를 불러오는 중이에요…</Notice>;
  return (
    <div className="flex flex-col items-start gap-2">
      <FormError id="home-triage-error" message={message(pages.error)} />
      <button
        type="button"
        onClick={() =>
          void (pages.isFetchNextPageError
            ? pages.fetchNextPage()
            : pages.refetch())
        }
        className="min-h-11 rounded-xl bg-muted px-4 text-sm font-medium focus-visible:focus-ring"
      >
        다시 시도
      </button>
    </div>
  );
}
