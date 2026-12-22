"use client";

import Link from "next/link";
import { useEffect } from "react";
import { resetSignedOutPath } from "@/features/auth";
import { KeepioWordmark } from "@/shared/ui/KeepioWordmark";

// FEAT-019 AC-09. 탈퇴를 마친 뒤 한 번 보이는 화면
export function GoodbyeScreen() {
  // 여기까지 왔으면 다음부터는 평소처럼 로그인 화면으로 보낸다
  useEffect(resetSignedOutPath, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface p-6 text-center text-foreground">
      <KeepioWordmark size={24} />
      <h1 className="mt-5 text-xl font-bold">탈퇴했어요</h1>
      <p className="mt-2 text-[15px] leading-relaxed break-keep text-muted-foreground">
        계정과 저장한 내용을 모두 지웠어요. 그동안 고마웠어요.
      </p>
      <Link
        href="/login"
        className="mt-7 inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground focus-visible:focus-ring"
      >
        처음으로
      </Link>
    </main>
  );
}
