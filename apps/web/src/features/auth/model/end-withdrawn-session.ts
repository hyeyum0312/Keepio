"use client";

import { forgetLastLoginMethod } from "./last-login-method";
import { clearSession } from "./session-store";

// FEAT-019 AC-09. 탈퇴가 끝난 브라우저를 비운다. 조회 캐시는 비로그인이 되면 AuthBootstrap이 비운다
export function endWithdrawnSession(nextPath: string) {
  forgetLastLoginMethod();
  clearSession(nextPath);
}
