"use client";

import { useMeControllerMe } from "@keepio/api-client";
import Link from "next/link";
import { useState } from "react";
import { NETWORK_ERROR_MESSAGE } from "@/shared/lib/network-error";
import { serverMessage } from "@/shared/lib/server-message";
import { FormError } from "@/shared/ui/FormParts";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { WithdrawModal } from "./WithdrawModal";

const CARD =
  "mt-3 divide-y divide-border-subtle rounded-[20px] bg-surface px-5 shadow-[0_1px_2px_var(--shadow-soft),0_6px_18px_var(--shadow-soft)]";
const ROW = "flex min-h-15 items-center justify-between gap-4 text-[15px]";

// SET-01 설정(FEAT-019 AC-06)
export function SettingsHome() {
  const me = useMeControllerMe();
  const [withdrawing, setWithdrawing] = useState(false);

  const profile = me.data?.status === 200 ? me.data.data : null;
  const error = me.isError
    ? NETWORK_ERROR_MESSAGE
    : me.data && me.data.status !== 200
      ? serverMessage(me.data)
      : null;

  return (
    <>
      <h1 className="text-lg font-bold tracking-[-0.01em]">설정</h1>

      <section aria-labelledby="settings-account">
        <h2 id="settings-account" className="mt-6 text-[15px] font-bold">
          계정
        </h2>
        <div className={CARD}>
          <div className={ROW}>
            <span className="shrink-0">이메일</span>
            {error ? (
              <FormError id="settings-error" message={error} />
            ) : (
              <span className="min-w-0 text-right break-all text-muted-foreground">
                {profile
                  ? (profile.email ?? "등록된 이메일이 없어요")
                  : "불러오는 중이에요…"}
              </span>
            )}
          </div>
          <div className={ROW}>
            화면 모드
            <ThemeToggle />
          </div>
        </div>
      </section>

      <section aria-labelledby="settings-info">
        <h2 id="settings-info" className="mt-6 text-[15px] font-bold">
          안내
        </h2>
        <ul className={CARD}>
          <li>
            <InfoLink href="/terms">이용약관</InfoLink>
          </li>
          <li>
            <InfoLink href="/privacy">개인정보처리방침</InfoLink>
          </li>
        </ul>
      </section>

      <button
        type="button"
        onClick={() => setWithdrawing(true)}
        className="mt-6 min-h-11 rounded text-sm text-muted-foreground underline underline-offset-3 focus-visible:focus-ring"
      >
        회원 탈퇴
      </button>
      {withdrawing && <WithdrawModal onClose={() => setWithdrawing(false)} />}
    </>
  );
}

function InfoLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className={`${ROW} rounded hover:underline focus-visible:focus-ring`}
    >
      {children}
      <span aria-hidden="true">›</span>
    </Link>
  );
}
