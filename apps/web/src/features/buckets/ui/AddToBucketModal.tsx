"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { bucketCover } from "@/shared/lib/bucket-art";
import { useToast } from "@/shared/ui/Toast";
import { useBucketActions, useBucketList } from "../model/useBuckets";
import { BucketFormModal } from "./BucketFormModal";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, Modal } from "@/shared/ui/Modal";

// FEAT-016 AC-07·10. 내 링크 선택 막대·⋯ 메뉴의 "버킷에 추가", 버킷 안 "다른 버킷에도 넣기".
// 넣기만 한다(빼기는 버킷 안에서). 여러 버킷을 함께 고를 수 있고, 넣은 링크는 각 버킷 맨 뒤에 붙는다.
// 이미 들어 있는 수(containsCount)는 서버가 센다. 모두 들어 있으면 체크된 채 비활성
const MAX_LINKS = 100;

export function AddToBucketModal({
  bookmarkIds,
  onClose,
}: {
  bookmarkIds: string[];
  onClose: (added: boolean) => void;
}) {
  const id = useId();
  const router = useRouter();
  const toast = useToast();
  // 한 번에 넣을 수 있는 링크 수(서버 한도와 같다)
  const tooMany = bookmarkIds.length > MAX_LINKS;
  const list = useBucketList("updated", tooMany ? undefined : bookmarkIds);
  const actions = useBucketActions();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const buckets = list.data ?? [];
  const needle = query.trim().toLocaleLowerCase("ko");
  const found = needle
    ? buckets.filter((b) => b.title.toLocaleLowerCase("ko").includes(needle))
    : buckets;
  const count = bookmarkIds.length;

  function afterAdd(results: { bucketId: string; addedCount: number }[]) {
    const added = results.reduce((n, r) => n + r.addedCount, 0);
    const first = results[0];
    const title = buckets.find((b) => b.id === first?.bucketId)?.title;
    if (results.length === 1 && first) {
      toast(
        added > 0
          ? `‘${title ?? "버킷"}’에 ${first.addedCount}개 넣었어요`
          : "이미 모두 들어 있어요",
        "success",
        {
          label: "버킷 보기",
          onAction: () => router.push(`/buckets/${first.bucketId}`),
        },
      );
    } else {
      toast(`${results.length}개 버킷에 넣었어요`);
    }
    onClose(true);
  }

  async function add() {
    if (chosen.length === 0 || busy || tooMany) return;
    setBusy(true);
    setError(null);
    const r = await actions.add(chosen, bookmarkIds);
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    afterAdd(r.value);
  }

  if (creating) {
    return (
      <BucketFormModal
        mode="create"
        onClose={() => setCreating(false)}
        onSubmit={async (input) => {
          const created = await actions.create(input);
          if (!created.ok) return created.message;
          const r = await actions.add([created.value.id], bookmarkIds);
          if (!r.ok) return r.message;
          toast(`‘${created.value.title}’에 ${count}개 넣었어요`, "success", {
            label: "버킷 보기",
            onAction: () => router.push(`/buckets/${created.value.id}`),
          });
          onClose(true);
          return null;
        }}
      />
    );
  }

  return (
    <Modal
      title={`버킷에 추가 ${count}개`}
      onClose={() => !busy && onClose(false)}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => onClose(false)}
            className={BUTTON_SECONDARY}
          >
            취소
          </button>
          <button
            type="button"
            disabled={chosen.length === 0 || busy || tooMany}
            onClick={() => void add()}
            className={BUTTON_PRIMARY}
          >
            {busy
              ? "넣는 중…"
              : chosen.length > 1
                ? `${chosen.length}개 버킷에 넣기`
                : "넣기"}
          </button>
        </>
      }
    >
      {buckets.length > 0 && (
        <>
          <label htmlFor={`${id}-q`} className="sr-only">
            버킷 찾기
          </label>
          <input
            id={`${id}-q`}
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="버킷 찾기"
            className="min-h-11 w-full kp-field text-sm"
          />
        </>
      )}
      <ul aria-label="버킷" className="-mx-2 mt-2 max-h-80 overflow-y-auto">
        {list.isPending && (
          <li className="px-3 py-3 text-sm text-muted-foreground">
            불러오는 중이에요…
          </li>
        )}
        {list.isSuccess && buckets.length === 0 && (
          <li className="px-3 py-3 text-sm text-muted-foreground">
            아직 버킷이 없어요.
          </li>
        )}
        {list.isSuccess && buckets.length > 0 && found.length === 0 && (
          <li className="px-3 py-3 text-sm text-muted-foreground">
            일치하는 버킷이 없어요.
          </li>
        )}
        {found.map((bucket) => {
          const contains = bucket.containsCount ?? 0;
          const full = contains >= count;
          const checked = full || chosen.includes(bucket.id);
          return (
            <li key={bucket.id}>
              <label
                className={`flex min-h-15 items-center gap-3 rounded-xl px-2 py-2 ${full ? "" : "cursor-pointer hover:bg-muted"}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={full || busy}
                  onChange={(e) =>
                    setChosen((list) =>
                      e.target.checked
                        ? [...list, bucket.id]
                        : list.filter((x) => x !== bucket.id),
                    )
                  }
                  className="size-5 shrink-0 accent-primary"
                />
                <span className="relative h-9 w-14 shrink-0 overflow-hidden rounded-lg">
                  <Image
                    src={bucketCover(bucket)}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">
                    {bucket.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    링크 {bucket.itemCount}개
                    {full
                      ? " · 모두 들어 있음"
                      : contains > 0
                        ? ` · 고른 링크 중 ${contains}개 들어 있음`
                        : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={busy || tooMany}
        onClick={() => setCreating(true)}
        className="mt-2 flex min-h-13 w-full items-center gap-3 border-t border-border-subtle px-1 pt-2 text-left text-[15px] font-semibold focus-visible:focus-ring disabled:opacity-50"
      >
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-14 items-center justify-center rounded-lg border-[1.5px] border-dashed border-border text-muted-foreground"
        >
          +
        </span>
        새 버킷 만들고 넣기
      </button>
      {tooMany && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          한 번에 100개까지 넣을 수 있어요.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </Modal>
  );
}
