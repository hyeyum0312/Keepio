"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ServerMessageError } from "@/features/bookmarks";
import { bucketCover } from "@/shared/lib/bucket-art";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { FormError, Notice } from "@/shared/ui/FormParts";
import { useToast } from "@/shared/ui/Toast";
import { displayAddress, pageAddress } from "../lib/page-address";
import { sharedDate } from "../lib/shared-date";
import {
  type PublicationListItemResponse,
  usePublicationList,
} from "../model/usePublications";
import { CopyAddressButton } from "./CopyAddressButton";
import { ShareModal } from "./ShareModal";

const BUTTON =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-semibold focus-visible:focus-ring md:flex-none";

// PUB-01 공유한 페이지(FEAT-018 AC-16). 공유 중인 버킷만, 최근에 켠 순서(서버)
export function SharedPagesHome() {
  const list = usePublicationList();
  const toast = useToast();
  // 끄면 목록에서 빠지므로 모달은 줄이 아니라 여기서 그린다
  const [managing, setManaging] = useState<PublicationListItemResponse | null>(
    null,
  );

  if (list.isPending) return <Notice>불러오는 중이에요…</Notice>;
  if (list.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <FormError
          id="publication-list-error"
          message={
            list.error instanceof ServerMessageError
              ? list.error.message
              : NETWORK_ERROR_MESSAGE
          }
        />
        <button
          type="button"
          onClick={() => void list.refetch()}
          className="min-h-11 rounded-xl bg-muted px-4 text-sm font-medium focus-visible:focus-ring"
        >
          다시 시도
        </button>
      </div>
    );
  }
  const pages = list.data;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-bold tracking-[-0.01em]">
          공유한 페이지
          {pages.length > 0 && (
            <span className="ml-1.5 text-sm font-medium text-muted-foreground">
              {pages.length}개
            </span>
          )}
        </h1>
        {pages.length > 0 && (
          <p className="mt-1 text-sm text-muted-foreground">
            링크를 아는 사람은 누구나 볼 수 있어요.
          </p>
        )}
      </div>

      {pages.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-border px-6 py-14 text-center">
          <p className="text-[17px] font-bold">아직 공유한 페이지가 없어요</p>
          <p className="text-sm text-muted-foreground">
            버킷을 열고 [공유 페이지 만들기]를 눌러 보세요.
          </p>
          <Link
            href="/buckets"
            className="mt-2 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring"
          >
            버킷 보러 가기
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-border-subtle rounded-[20px] bg-surface shadow-[0_1px_2px_var(--shadow-soft),0_6px_18px_var(--shadow-soft)]">
          {pages.map((page) => {
            const address = pageAddress(page.publication.slug);
            return (
              <li
                key={page.id}
                className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4 md:px-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <span className="relative block h-18 w-28 shrink-0 overflow-hidden rounded-xl bg-muted">
                    <Image
                      src={bucketCover(page)}
                      alt=""
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/buckets/${page.id}`}
                      className="block truncate rounded text-base font-bold hover:underline focus-visible:focus-ring"
                    >
                      {page.title}
                    </Link>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      링크 {page.itemCount}개 ·{" "}
                      {sharedDate(page.publication.publishedAt)} 공유
                    </p>
                    <p className="mt-1 truncate text-[13px] text-foreground/85">
                      {displayAddress(address)}
                      {page.publication.showNotes && " · 메모 보임"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <CopyAddressButton
                    address={address}
                    name={page.title}
                    className={BUTTON}
                    onFail={() =>
                      toast(
                        "주소를 복사하지 못했어요. [공유 관리]에서 직접 복사해 주세요.",
                        "error",
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setManaging(page)}
                    className={BUTTON}
                  >
                    공유 관리<span className="sr-only">: {page.title}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {managing && (
        <ShareModal
          bucket={managing}
          publication={managing.publication}
          onClose={() => setManaging(null)}
        />
      )}
    </div>
  );
}
