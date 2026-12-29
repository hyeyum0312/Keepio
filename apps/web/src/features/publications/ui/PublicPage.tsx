import type {
  PublicPageItemResponse,
  PublicPageResponse,
} from "@keepio/api-client";
import Image from "next/image";
import Link from "next/link";
import { BookmarkThumb } from "@/features/bookmarks";
import { coverByNumber } from "@/shared/lib/bucket-art";
import { KeepioWordmark } from "@/shared/ui/KeepioWordmark";

// 서버에서 그리므로 시간대를 고정한다(서버는 UTC)
const DATE = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeZone: "Asia/Seoul",
});

// FEAT-019 AC-03·04. 신고는 약관의 "신고와 공유 중단" 절로 간다
const INFO_LINKS = [
  { href: "/terms", label: "이용약관" },
  { href: "/privacy", label: "개인정보처리방침" },
  { href: "/terms#report", label: "신고" },
];

// PUBLIC-01 공유 페이지(FEAT-018 AC-08~11·15). 로그인과 관계없이 같은 화면이고, 늘 라이트 모드다(07-BRAND 4장)
export function PublicPage({ page }: { page: PublicPageResponse }) {
  return (
    <div
      data-theme="light"
      className="flex min-h-dvh flex-col bg-surface text-foreground"
    >
      <main className="mx-auto w-full max-w-[1104px] flex-1 px-5 min-[860px]:px-10">
        <header className="flex flex-col gap-6 border-b border-border-subtle pt-5 pb-8 min-[860px]:grid min-[860px]:grid-cols-2 min-[860px]:items-center min-[860px]:gap-14 min-[860px]:py-14">
          <span className="relative block aspect-16/10 overflow-hidden rounded-3xl bg-muted min-[860px]:order-2">
            <Image
              src={coverByNumber(page.coverArt)}
              alt=""
              fill
              priority
              sizes="(min-width: 860px) 484px, 100vw"
              className="object-cover"
            />
          </span>
          <div className="min-w-0">
            <h1 className="text-[32px] leading-tight font-bold tracking-[-0.03em] break-words break-keep min-[860px]:text-5xl">
              {page.title}
            </h1>
            {page.description && (
              <p className="mt-3 text-base leading-relaxed break-words text-foreground/85 min-[860px]:mt-4 min-[860px]:text-lg">
                {page.description}
              </p>
            )}
            <p className="mt-5 text-sm text-muted-foreground">
              링크 {page.itemCount}개 · {DATE.format(new Date(page.updatedAt))}{" "}
              업데이트
            </p>
          </div>
        </header>
        {page.items.length === 0 ? (
          <p className="py-20 text-center text-base text-muted-foreground">
            아직 담긴 링크가 없어요.
          </p>
        ) : (
          <LinkList items={page.items} layout={page.layout} />
        )}
      </main>
      <footer className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-[1104px] flex-wrap items-center justify-between gap-6 px-5 py-9 min-[860px]:px-10 min-[860px]:py-12">
          <div className="flex flex-col gap-3 [--logo-mark:var(--logo-mark-on-tile)]">
            <KeepioWordmark size={22} />
            <p className="text-xl font-bold tracking-[-0.01em]">
              나도 링크를 모아 공유해 보세요
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center rounded-full bg-surface px-6 text-base font-bold text-foreground focus-visible:focus-ring"
          >
            keepio 시작하기
          </Link>
        </div>
        <nav
          aria-label="안내"
          className="mx-auto flex w-full max-w-[1104px] flex-wrap gap-x-5 px-5 pb-6 text-sm min-[860px]:px-10"
        >
          {INFO_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center rounded opacity-80 hover:underline hover:opacity-100 focus-visible:focus-ring"
            >
              {label}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}

// FEAT-020 AC-08. 주인이 고른 보기 방식. 두 방식 모두 메모는 링크 밖에 두어 글자를 고를 수 있다
function LinkList({
  items,
  layout,
}: {
  items: PublicPageItemResponse[];
  layout: PublicPageResponse["layout"];
}) {
  const list = layout === "list";
  return (
    <ul
      aria-label="링크 목록"
      className={
        list
          ? "divide-y divide-border-subtle pt-1 pb-12 min-[860px]:pt-3 min-[860px]:pb-18"
          : "grid gap-x-6 gap-y-8 pt-8 pb-16 min-[480px]:grid-cols-2 min-[860px]:grid-cols-3 min-[860px]:gap-y-10 min-[860px]:pt-10 min-[860px]:pb-22"
      }
    >
      {items.map((item, index) => {
        const thumb = (
          <BookmarkThumb
            pageUrl={item.url}
            faviconUrl={item.faviconUrl}
            thumbnail={{
              status: item.thumbnail?.url ? "ready" : "failed",
              url: item.thumbnail?.url ?? null,
              sourceUrl: item.thumbnail?.sourceUrl ?? null,
            }}
            variant={list ? "row" : "card"}
          />
        );
        // 공개 응답에는 링크 ID가 없다. 이 목록은 서버에서 한 번 그리고 바뀌지 않는다
        return list ? (
          <li
            key={index}
            className="relative flex gap-3.5 py-4 min-[860px]:items-center min-[860px]:gap-6 min-[860px]:py-5"
          >
            {thumb}
            <div className="min-w-0 flex-1">
              {/* 줄 전체를 누를 수 있게 링크 영역을 넓힌다. 메모는 그 위에 올린다 */}
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:focus-ring"
              >
                <h2 className="text-[15px] leading-normal font-bold break-words break-keep group-hover:underline min-[860px]:text-lg">
                  {item.title}
                </h2>
                <SiteHost host={item.siteHost} />
              </a>
              {item.note && <Note text={item.note} />}
            </div>
          </li>
        ) : (
          <li key={index} className="min-w-0">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-2xl focus-visible:focus-ring"
            >
              <span className="block overflow-hidden rounded-2xl">{thumb}</span>
              <h2 className="mt-3.5 text-base leading-normal font-bold break-words break-keep group-hover:underline">
                {item.title}
              </h2>
              <SiteHost host={item.siteHost} />
            </a>
            {item.note && <Note text={item.note} />}
          </li>
        );
      })}
    </ul>
  );
}

function SiteHost({ host }: { host: string }) {
  return (
    <p className="mt-1 truncate text-[13px] text-muted-foreground">
      {host}
      <span className="sr-only"> (새 탭)</span>
    </p>
  );
}

function Note({ text }: { text: string }) {
  return (
    <p className="relative z-10 mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground/85">
      {text}
    </p>
  );
}
