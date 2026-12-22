"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Input } from "@/shared/ui/Input";
import { KeepioWordmark } from "@/shared/ui/KeepioWordmark";
import { type IconName, NavIcon } from "./NavIcon";

type NavItem = {
  label: string;
  icon: IconName;
  href?: string;
  // 아직 기능이 없는 메뉴: 보이기는 다른 메뉴와 같고, 누르면 이동하지 않으며 "준비 중"으로 읽힌다
  soon?: boolean;
};

const MAIN: NavItem[] = [
  { label: "홈", icon: "home", href: "/" },
  { label: "내 링크", icon: "links", href: "/links" },
  // 카테고리는 따로 두지 않는다: 내 링크의 카테고리 칩으로 보고, 관리는 칩 줄에서(2026-11-21 사용자 결정)
  // FEAT-016 AC-24
  { label: "버킷", icon: "bucket", href: "/buckets" },
  // FEAT-018 AC-17
  { label: "공유한 페이지", icon: "pages", href: "/publications" },
  // AI 도구(MCP)에서 내 링크를 쓰게 하는 연결 설정. 기능은 나중에(목록만). 위쪽 막대에서는 짧게 "MCP"
  { label: "MCP", icon: "plug", soon: true },
];
const TABS: NavItem[] = [
  { label: "홈", icon: "home", href: "/" },
  { label: "링크", icon: "links", href: "/links" },
  { label: "버킷", icon: "bucket", href: "/buckets" },
  { label: "공유", icon: "pages", href: "/publications" },
];

// 로그인 뒤 화면의 틀(FEAT-009). 2026-12-04 HOME-02 v5: 사이드바를 없애고 메뉴를 위쪽 막대로 옮겼다(사용자 결정).
// PC 위쪽 막대 = 로고 · 메뉴 | 검색 · 알림 · 계정, 본문과 같은 1024px 폭으로 가운데. 아래 연한 선.
// 모바일은 머리(로고·계정) + 하단 탭. 휴지통·설정·화면 모드·개발용 링크는 계정 메뉴에 있다
export function AppShell({
  account,
  children,
}: {
  // 계정 버튼(아래로 열림). PC 위쪽 막대와 모바일 머리에 같은 것을 쓴다
  account?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  function item({ label: text, href, soon }: NavItem) {
    const base =
      "inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-[15px] whitespace-nowrap focus-visible:focus-ring";
    if (soon || !href) {
      return (
        <span
          key={text}
          role="link"
          aria-disabled="true"
          title="준비 중"
          className={`${base} cursor-default font-medium text-muted-foreground`}
        >
          {text}
          <span className="sr-only"> (준비 중)</span>
        </span>
      );
    }
    const active = isActive(pathname, href);
    return (
      <Link
        key={text}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`${base} font-semibold ${active ? "bg-primary text-primary-foreground" : "text-foreground/85 hover:bg-muted"}`}
      >
        {text}
      </Link>
    );
  }

  return (
    <div className="min-h-dvh bg-background pb-24 text-foreground md:pb-0">
      <div className="border-b border-border-subtle">
        <header className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 py-3 md:gap-6 md:px-10">
          <Link
            href="/"
            aria-label="keepio 홈"
            className="inline-flex shrink-0 items-center rounded-lg focus-visible:focus-ring"
          >
            <KeepioWordmark size={24} />
          </Link>
          <nav
            aria-label="주요 메뉴"
            className="hidden min-w-0 items-center gap-1 md:flex"
          >
            {MAIN.map(item)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {/* 1024px 이상에서만(좁으면 메뉴가 먼저). 바탕 #F8F8F8 위라 흰 면 + 연한 선 */}
            <div className="relative hidden w-64 lg:block">
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="pointer-events-none absolute top-1/2 left-[15px] -translate-y-1/2 text-muted-foreground"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4 4" />
              </svg>
              <label htmlFor="app-search" className="sr-only">
                검색 (준비 중)
              </label>
              <Input
                variant="search"
                id="app-search"
                type="search"
                disabled
                title="준비 중"
                placeholder="링크, 버킷, 태그 검색"
                className="pl-[42px]!"
              />
            </div>
            <span
              role="button"
              aria-disabled="true"
              aria-label="알림 (준비 중)"
              title="준비 중"
              className="inline-flex size-11 items-center justify-center rounded-full text-foreground"
            >
              <NavIcon name="bell" />
            </span>
            {account}
          </div>
        </header>
      </div>
      {children}
      <nav
        aria-label="하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border-subtle bg-background px-2 pt-1.5 pb-4 md:hidden"
      >
        {TABS.map(({ label: text, icon, href, soon }) =>
          soon || !href ? (
            <span
              key={text}
              role="link"
              aria-disabled="true"
              title="준비 중"
              className="flex min-h-12 flex-col items-center justify-center gap-1 text-caption text-muted-foreground"
            >
              <NavIcon name={icon} />
              {text}
              <span className="sr-only">(준비 중)</span>
            </span>
          ) : (
            <Link
              key={text}
              href={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-caption focus-visible:focus-ring ${isActive(pathname, href) ? "font-semibold text-foreground" : "text-muted-foreground"}`}
            >
              <NavIcon name={icon} />
              {text}
            </Link>
          ),
        )}
      </nav>
    </div>
  );
}

// 하위 화면(버킷 상세·비교)에서도 그 메뉴를 지금 화면으로 본다. 홈은 정확히 "/"일 때만
function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}
