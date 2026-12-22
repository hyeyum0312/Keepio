"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { refreshSession } from "../model/refresh-session";
import { getAuthStatus, subscribeAuthStatus } from "../model/session-store";

// 공유 페이지(FEAT-018)와 약관·방침·탈퇴 뒤 화면(FEAT-019)은 로그인과 상관없이 같은 화면이라 확인하지 않는다.
// 다른 화면으로 옮기면 그때 확인한다
const PUBLIC_PATHS = ["/terms", "/privacy", "/goodbye"];
function isPublicPath(path: string | null) {
  return (
    path !== null && (path.startsWith("/p/") || PUBLIC_PATHS.includes(path))
  );
}

// FEAT-006 AC-05·AC-06. 앱 시작 시 refresh 1번으로 로그인 상태를 되살리고(새로고침 유지),
// 비로그인이 되면 사용자 데이터 캐시를 비운다(다른 사용자의 데이터가 남지 않게)
export function AuthBootstrap() {
  const queryClient = useQueryClient();
  const isPublicPage = isPublicPath(usePathname());

  useEffect(() => {
    if (!isPublicPage && getAuthStatus() === "checking") void refreshSession();
  }, [isPublicPage]);

  useEffect(
    () =>
      subscribeAuthStatus(() => {
        if (getAuthStatus() === "anonymous") queryClient.clear();
      }),
    [queryClient],
  );

  return null;
}
