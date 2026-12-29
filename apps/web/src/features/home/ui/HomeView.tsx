import Link from "next/link";
import { BucketTiles, type BucketTile } from "./BucketTiles";
import { HomeIcon } from "./HomeIcons";
import { SharedPages, type SharedPage } from "./SharedPages";

function Section({
  id,
  title,
  count,
  sample = false,
  intro,
  seeAllHref,
  action,
  boxed = false,
  children,
}: {
  id: string;
  title: string;
  // 서버가 준 정확한 개수만 넘긴다(일부 페이지로 세지 않는다)
  count?: number;
  // 예시 화면: 개수 대신 회색 "예시" 표시
  sample?: boolean;
  // 제목 아래 한 줄 안내(예시 화면의 버킷 등)
  intro?: string;
  // "전체 보기"가 갈 곳. 없으면 준비 중
  seeAllHref?: string;
  // 제목 줄의 버튼(AI로 한 번에 정리). 좁은 화면에서는 제목 아래 줄로 내려간다
  action?: React.ReactNode;
  // 내용(목록)만 흰 카드 + 그림자로 감싼다. 제목은 카드 밖(최근 추가한 링크와 같은 구조, 2026-12-04 사용자 요청).
  // 카드 높이는 내용만큼(즐겨찾기는 3줄까지 보이고 안에서 스크롤, 2026-12-04 사용자 요청. 이전에는 옆 칸 높이까지 늘였다)
  boxed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 px-6 md:px-0">
        {/* 제목 줄 끝에 "전체 보기"(세 섹션 공통) */}
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 id={id} className="flex items-center gap-2 text-base font-bold">
            {title}
            {sample ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
                예시
              </span>
            ) : (
              count !== undefined && (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold text-muted-foreground">
                  {count}개
                </span>
              )
            )}
          </h2>
          {action && (
            <div className="order-last w-full empty:hidden md:order-none md:ml-auto md:w-auto">
              {action}
            </div>
          )}
          <SeeAll section={title} href={seeAllHref} />
        </div>
        {intro && <p className="text-sm text-muted-foreground">{intro}</p>}
      </div>
      <div
        className={
          boxed
            ? "mx-6 rounded-[20px] bg-surface p-5 shadow-[0_1px_2px_var(--shadow-soft),0_8px_24px_var(--shadow-soft)] md:mx-0"
            : "px-6 md:px-0"
        }
      >
        {children}
      </div>
    </section>
  );
}

// "전체 보기 →": 목록 화면이 생기기 전에는 누를 수 없고 "준비 중"으로 읽힌다
function SeeAll({ href, section }: { href?: string; section: string }) {
  const body = (
    <>
      전체 보기 <HomeIcon name="arrow" size={16} />
    </>
  );
  const cls =
    "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg text-sm text-muted-foreground";
  return href ? (
    <Link
      href={href}
      aria-label={`${section} 전체 보기`}
      className={`${cls} hover:text-foreground focus-visible:focus-ring`}
    >
      {body}
    </Link>
  ) : (
    <span
      role="link"
      aria-disabled="true"
      aria-label={`${section} 전체 보기 (준비 중)`}
      title="준비 중"
      className={cls}
    >
      {body}
    </span>
  );
}

// 홈(FEAT-009, HOME-02 v4 2026-12-04): 링크 저장 → [최근 추가한 링크 | 즐겨찾기] → 버킷 → 공유용 링크. 비어 있는 섹션은 그리지 않는다.
// 즐겨찾기(FEAT-015)는 하나도 없으면 그리지 않는다(예시 화면에도 없음)
// 검색·알림·계정은 앱 틀 위쪽 막대에 있다. PC는 맨 위에 링크 저장 카드(savePanel),
// 모바일은 본문 저장 칸 없이 오른쪽 아래 + 버튼(mobileAdd)으로 연다
export function HomeView({
  triage,
  triageCount,
  triageTitle = "최근 추가한 링크",
  triageAction,
  favorites,
  favoriteCount,
  buckets,
  bucketCount,
  bucketAction,
  pages,
  pageCount,
  pagesHref,
  savePanel,
  mobileAdd,
  sample = false,
}: {
  triage: React.ReactNode;
  triageCount?: number;
  // 미분류가 남아 있으면 "정리할 링크", 다 정리했으면 "최근 추가한 링크"(FEAT-009 AC-17)
  triageTitle?: string;
  // FEAT-021 AI로 한 번에 정리
  triageAction?: React.ReactNode;
  favorites?: React.ReactNode;
  favoriteCount?: number;
  buckets: BucketTile[];
  // FEAT-016 AC-25. 전체 버킷 수(서버)와 마지막 "+ 새 버킷" 타일. 버킷이 0개면 타일만 보인다
  bucketCount?: number;
  bucketAction?: React.ReactNode;
  pages: SharedPage[];
  // FEAT-018 AC-18. 공유 중인 페이지 전체 수(서버)와 "전체 보기"가 갈 곳(예시·미리보기는 없음)
  pageCount?: number;
  pagesHref?: string;
  savePanel?: React.ReactNode;
  mobileAdd?: React.ReactNode;
  // 링크가 하나도 없는 첫 화면(예시로 채움)
  sample?: boolean;
}) {
  return (
    // 위쪽 막대와 같은 폭(max-w-5xl)으로 가운데 정렬한다(2026-12-04). 검색칸과 왼쪽 끝이 맞는다
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 pt-6 pb-16 md:gap-12 md:px-10 md:pt-8">
      {savePanel && <div className="hidden md:block">{savePanel}</div>}
      {/* FEAT-009 AC-14(2026-12-04): 최근 추가한 링크 | 즐겨찾기 2분할(1280px 이상). 하나만 있으면 전체 폭, 좁으면 한 칸으로 쌓는다 */}
      {/* 즐겨찾기 카드는 내용 높이만큼(3줄까지 보이고 안에서 스크롤, 2026-12-04 사용자 요청). 옆 칸 높이까지 늘이지 않는다 */}
      {(triage || favorites) && (
        <div
          className={
            triage && favorites
              ? "flex flex-col gap-10 md:gap-12 xl:grid xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-6"
              : "contents"
          }
        >
          {triage && (
            <Section
              id="home-triage"
              title={triageTitle}
              // 2026-11-21: 전체 보기는 내 링크로
              seeAllHref="/links"
              count={triageCount}
              action={triageAction}
              sample={sample}
            >
              {triage}
            </Section>
          )}
          {favorites && (
            <Section
              id="home-favorites"
              title="즐겨찾기"
              seeAllHref="/links?chip=favorite"
              count={favoriteCount}
              boxed
            >
              {favorites}
            </Section>
          )}
        </div>
      )}
      {(buckets.length > 0 || bucketAction) && (
        <Section
          id="home-buckets"
          title="버킷"
          count={sample ? undefined : (bucketCount ?? buckets.length)}
          sample={sample}
          // 실제 버킷(만들기 타일이 있을 때)만 목록으로 간다. 예시·미리보기는 준비 중
          seeAllHref={bucketAction ? "/buckets" : undefined}
          intro={
            sample
              ? "주제별로 모아 두고, 링크 하나로 한 번에 공유해요."
              : buckets.length === 0
                ? "주제별로 링크를 모아 먼저 볼 순서를 정하고, 나란히 비교해요."
                : undefined
          }
        >
          <BucketTiles buckets={buckets} trailing={bucketAction} />
        </Section>
      )}
      {pages.length > 0 && (
        <Section
          id="home-pages"
          title="공유용 링크"
          count={sample ? undefined : (pageCount ?? pages.length)}
          sample={sample}
          seeAllHref={pagesHref}
        >
          <SharedPages pages={pages} sample={sample} />
        </Section>
      )}
      {mobileAdd}
    </main>
  );
}
