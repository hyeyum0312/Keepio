"use client";

import {
  useAccountControllerWithdraw,
  useAccountControllerWithdrawalSummary,
} from "@keepio/api-client";
import { useState } from "react";
import { endWithdrawnSession } from "@/features/auth";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { serverMessage, submit } from "@/shared/lib/server-message";
import { FormError, Notice } from "@/shared/ui/FormParts";
import { BUTTON_SECONDARY, Modal } from "@/shared/ui/Modal";

const COUNT = new Intl.NumberFormat("ko-KR");

// SET-01-M1 회원 탈퇴 확인(FEAT-019 AC-07~10). 지워지는 내용을 보고 체크해야 누를 수 있다
export function WithdrawModal({ onClose }: { onClose: () => void }) {
  // 되돌릴 수 없는 일이라 늘 새로 센 개수를 보인다
  const summary = useAccountControllerWithdrawalSummary({
    query: { gcTime: 0, staleTime: 0 },
  });
  const withdraw = useAccountControllerWithdraw();
  const [confirmed, setConfirmed] = useState(false);
  // 성공하면 화면이 바뀔 때까지 진행 중으로 둔다(두 번 눌리지 않게)
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const counts = summary.data?.status === 200 ? summary.data.data : null;
  const countError = summary.isFetching
    ? null
    : summary.isError
      ? NETWORK_ERROR_MESSAGE
      : summary.data && summary.data.status !== 200
        ? serverMessage(summary.data)
        : null;

  async function onWithdraw() {
    setBusy(true);
    setError(null);
    const result = await submit(
      () => withdraw.mutateAsync(),
      (res) => res.status === 204,
    );
    if (!result.ok) {
      setError(result.message);
      setBusy(false);
      return;
    }
    // 로그인 상태가 끝나면 RequireAuth가 /goodbye로 보낸다
    endWithdrawnSession("/goodbye");
  }

  return (
    <Modal
      title="keepio를 탈퇴할까요?"
      description="아래 내용이 바로 지워지고 되돌릴 수 없어요."
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={BUTTON_SECONDARY}
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void onWithdraw()}
            disabled={!counts || !confirmed || busy}
            aria-busy={busy || undefined}
            className="min-h-11 rounded-xl bg-destructive px-4 text-sm font-semibold text-primary-foreground focus-visible:focus-ring disabled:opacity-50"
          >
            {busy ? "탈퇴하는 중…" : "탈퇴하기"}
          </button>
        </>
      }
    >
      {counts ? (
        <>
          <ul className="list-disc space-y-1 rounded-2xl bg-muted py-3.5 pr-4 pl-9 text-sm leading-relaxed break-keep">
            <li>계정과 로그인 정보</li>
            <li>
              저장한 링크 {COUNT.format(counts.bookmarkCount)}개, 올린 이미지
            </li>
            <li>카테고리, 태그, 버킷과 메모</li>
            {counts.publicationCount > 0 && (
              <li>
                공유 중인 페이지 {COUNT.format(counts.publicationCount)}개. 받은
                사람도 볼 수 없어요
              </li>
            )}
          </ul>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={busy}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="size-5 accent-primary focus-visible:focus-ring"
            />
            지워지는 내용을 확인했어요
          </label>
          <FormError id="withdraw-error" message={error} />
        </>
      ) : countError ? (
        <div className="flex flex-col items-start gap-3">
          <FormError id="withdraw-error" message={countError} />
          <button
            type="button"
            onClick={() => void summary.refetch()}
            className={BUTTON_SECONDARY}
          >
            다시 시도
          </button>
        </div>
      ) : (
        <Notice>불러오는 중이에요…</Notice>
      )}
    </Modal>
  );
}
