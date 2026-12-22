"use client";

import Link from "next/link";
import { CopyAddressButton } from "@/features/publications";
import { useToast } from "@/shared/ui/Toast";
import { HomeIcon } from "./HomeIcons";

export type SharedPage = {
  id: string;
  title: string;
  url: string;
  isPublic: boolean;
  // 버킷 상세. 예시·미리보기는 없음
  href?: string;
  // 복사할 전체 주소. 없으면 버튼을 그리지 않는다
  copyAddress?: string;
};

// 공유용 링크 목록(2026-11-21 시안: 테두리 상자 안의 행, 회색 아이콘). 공유 중인 페이지(FEAT-018 AC-18)와 예시·미리보기가 함께 쓴다.
// 예시(sample)는 누를 것이 없어 버튼을 그리지 않는다. 공유 관리는 "전체 보기"(PUB-01)와 버킷 상세에서 한다
export function SharedPages({
  pages,
  sample = false,
}: {
  pages: SharedPage[];
  sample?: boolean;
}) {
  const toast = useToast();
  return (
    <ul className="flex flex-col rounded-2xl border border-border-subtle bg-surface px-4 md:px-5">
      {pages.map((page) => (
        <li
          key={page.id}
          className="flex items-center gap-4 border-b border-border-subtle py-4 last:border-b-0"
        >
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground/80">
            <HomeIcon name="link" size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold">
              {page.href ? (
                <Link
                  href={page.href}
                  className="rounded hover:underline focus-visible:focus-ring"
                >
                  {page.title}
                </Link>
              ) : (
                page.title
              )}
            </p>
            <p className="truncate text-caption text-muted-foreground">
              {page.url}
            </p>
          </div>
          <span
            className={`hidden shrink-0 rounded-full px-2.5 py-1 text-caption font-semibold sm:inline ${
              page.isPublic
                ? "bg-success/10 text-success"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {page.isPublic ? "공개 중" : "비공개"}
          </span>
          {!sample && page.copyAddress && (
            <CopyAddressButton
              address={page.copyAddress}
              label="링크 복사"
              name={page.title}
              onFail={() => toast("링크를 복사하지 못했어요.", "error")}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-border-subtle px-3.5 text-sm focus-visible:focus-ring"
            />
          )}
        </li>
      ))}
    </ul>
  );
}
