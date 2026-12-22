"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LinkIcon, ServerMessageError } from "@/features/bookmarks";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { bucketCover } from "@/shared/lib/bucket-art";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { FormError, Notice } from "@/shared/ui/FormParts";
import { useToast } from "@/shared/ui/Toast";
import { relativeTime } from "../lib/relative-time";
import {
  type BucketResponse,
  type BucketSort,
  useBucketActions,
  useBucketList,
} from "../model/useBuckets";
import { BucketFormModal } from "./BucketFormModal";
import { CoverPickerModal } from "@/shared/ui/CoverPickerModal";
import { MenuButton } from "./MenuButton";
import { NewBucket } from "./NewBucket";

const SORTS: { value: BucketSort; label: string }[] = [
  { value: "updated", label: "최근 업데이트순" },
  { value: "created", label: "만든 순" },
  { value: "name", label: "이름순" },
];

const NEW_BUTTON =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring";

// BKT-01 버킷 목록(FEAT-016 AC-02~05). 카드 = 표지 · 이름 · "링크 N개 · 마지막 변경" · 설명 한 줄.
// 정렬은 화면 상태(새로 고침하면 최근 업데이트순). ⋯: 이름·상세정보 수정 · 표지 바꾸기 · 버킷 삭제(확인)
export function BucketsHome() {
  const [sort, setSort] = useState<BucketSort>("updated");
  const list = useBucketList(sort);
  const buckets = list.data ?? [];

  if (list.isPending) return <Notice>불러오는 중이에요…</Notice>;
  if (list.isError) {
    return (
      <FormError
        id="bucket-list-error"
        message={
          list.error instanceof ServerMessageError
            ? list.error.message
            : NETWORK_ERROR_MESSAGE
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-[-0.01em]">버킷</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            주제별로 링크를 모아 먼저 볼 순서를 정하고, 나란히 비교해요. 같은
            링크를 여러 버킷에 넣을 수 있어요.
          </p>
        </div>
        {buckets.length > 0 && (
          <NewBucket className={NEW_BUTTON}>
            <LinkIcon name="plus" size={16} />새 버킷
          </NewBucket>
        )}
      </div>

      {buckets.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-dashed border-border px-6 py-14 text-center">
          <p className="text-[17px] font-bold">아직 버킷이 없어요</p>
          <p className="text-sm text-muted-foreground">
            주제 하나를 정해 링크를 모아 보세요. 내 링크에서 고른 뒤 [버킷에
            추가]로 넣을 수도 있어요.
          </p>
          <NewBucket className={`${NEW_BUTTON} mt-2`}>
            <LinkIcon name="plus" size={16} />첫 버킷 만들기
          </NewBucket>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-bold">
              버킷{" "}
              <span className="text-sm font-medium text-muted-foreground">
                {buckets.length}개
              </span>
            </p>
            <label className="sr-only" htmlFor="bucket-sort">
              정렬
            </label>
            <select
              id="bucket-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as BucketSort)}
              className="min-h-10 rounded-xl border border-border-subtle bg-surface px-3 text-sm focus-visible:focus-ring"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <ul
            aria-busy={list.isPlaceholderData || undefined}
            className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5"
          >
            {buckets.map((bucket) => (
              <BucketCard key={bucket.id} bucket={bucket} />
            ))}
            <li>
              <NewBucket className="flex size-full min-h-48 flex-col items-center justify-center gap-1.5 rounded-[20px] border-[1.5px] border-dashed border-border text-[15px] font-semibold text-foreground hover:bg-surface focus-visible:focus-ring">
                <LinkIcon name="plus" size={22} />새 버킷
              </NewBucket>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}

function BucketCard({ bucket }: { bucket: BucketResponse }) {
  const actions = useBucketActions();
  const toast = useToast();
  const [dialog, setDialog] = useState<"edit" | "cover" | "delete" | null>(
    null,
  );

  return (
    <li className="group relative flex flex-col rounded-[20px] bg-surface p-2.5 pb-4 shadow-[0_1px_2px_var(--shadow-soft),0_6px_18px_var(--shadow-soft)] md:p-3 md:pb-4">
      <Link
        href={`/buckets/${bucket.id}`}
        className="flex flex-col rounded-xl focus-visible:focus-ring"
      >
        <span className="relative block aspect-16/10 overflow-hidden rounded-[14px] bg-muted">
          <Image
            src={bucketCover(bucket)}
            alt=""
            fill
            sizes="(min-width: 768px) 320px, 50vw"
            className="object-cover"
          />
        </span>
        <span className="mt-3 truncate px-1 text-base font-bold">
          {bucket.title}
        </span>
        <span className="mt-1 px-1 text-[13px] text-muted-foreground">
          링크 {bucket.itemCount}개 · {relativeTime(bucket.updatedAt)}
        </span>
        {bucket.description && (
          <span className="mt-1.5 truncate px-1 text-[13px] text-foreground/80">
            {bucket.description}
          </span>
        )}
      </Link>
      {/* PC는 카드에 올리거나 포커스가 있을 때, 모바일은 늘 보인다 */}
      <div className="absolute top-4 right-4 rounded-full bg-surface/90 shadow-sm md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        <MenuButton
          label={`버킷 메뉴: ${bucket.title}`}
          title={bucket.title}
          items={[
            {
              label: "이름·상세정보 수정",
              icon: "pencil",
              onSelect: () => setDialog("edit"),
            },
            {
              label: "표지 바꾸기",
              icon: "image",
              onSelect: () => setDialog("cover"),
            },
            {
              label: "버킷 삭제",
              icon: "trash",
              destructive: true,
              separated: true,
              onSelect: () => setDialog("delete"),
            },
          ]}
        />
      </div>
      {dialog === "edit" && (
        <BucketFormModal
          mode="edit"
          initial={{
            title: bucket.title,
            description: bucket.description ?? "",
          }}
          onClose={() => setDialog(null)}
          onSubmit={async (input) => {
            const r = await actions.update(bucket.id, input);
            if (!r.ok) return r.message;
            setDialog(null);
            return null;
          }}
        />
      )}
      {dialog === "cover" && (
        <CoverPickerModal
          bucket={bucket}
          onClose={() => setDialog(null)}
          onSave={async (coverArt) => {
            const r = await actions.update(bucket.id, { coverArt });
            if (!r.ok) return r.message;
            setDialog(null);
            return null;
          }}
        />
      )}
      {dialog === "delete" && (
        <DeleteBucketDialog
          title={bucket.title}
          shared={bucket.publication?.active}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            const r = await actions.remove(bucket.id);
            if (r.ok) toast("버킷을 삭제했어요");
            else toast(r.message, "error");
          }}
        />
      )}
    </li>
  );
}

// AC-05. 링크는 내 링크에 남고 순서·버킷 메모만 사라진다
export function DeleteBucketDialog({
  title,
  shared = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  // 공유 중이면 페이지도 닫힌다고 알린다(FEAT-018 AC-21)
  shared?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <ConfirmDialog
      title={`‘${title}’ 버킷을 삭제할까요?`}
      description={`링크는 내 링크에 남아요. 이 버킷의 순서와 버킷 메모는 사라져요.${shared ? " 공유 페이지도 닫혀요." : ""}`}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
