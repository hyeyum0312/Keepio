"use client";

import { useEffect } from "react";

// 모달·시트가 열려 있는 동안 뒤 화면이 스크롤되지 않게 막는다(2026-12-04 사용자 요청).
// 여러 개가 겹쳐 열려도(관리 모달 위 확인 창 등) 마지막 것이 닫힐 때만 풀린다.
// html에 걸어 스크롤바 자리(scrollbar-gutter: stable)는 그대로라 화면이 옆으로 밀리지 않는다
let locks = 0;
let previous = "";

export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    if (locks === 0) {
      previous = root.style.overflow;
      root.style.overflow = "hidden";
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) root.style.overflow = previous;
    };
  }, [active]);
}
