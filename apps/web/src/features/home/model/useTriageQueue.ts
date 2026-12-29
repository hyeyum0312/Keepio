"use client";

import { useState } from "react";

// 최근 추가한 링크(옛 정리할 링크)를 한 장씩 보여 준다. 건너뛴 링크는 미분류로 남고, 이번 방문(화면을 떠나기 전)에는 다시 나오지 않는다(FEAT-009).
// 보고 있는 링크는 건너뛰거나 저장할 때까지 그 자리에 둔다: 카테고리를 만들어 적용하면 목록을 다시 받으며
// 순서(미분류 먼저)가 바뀌는데, 그때 다른 링크로 넘어가지 않고 골라진 카테고리를 그대로 보여 준다.
// show(id): 홈에서 링크를 저장·복구하면 그 링크로 바로 바꾼다(FEAT-009 AC-13). 목록에 아직 없으면(다시 받는 중)
// 지금 링크를 두었다가 목록에 들어오는 렌더에서 바꾼다
export function useTriageQueue<T extends { id: string }>(items: T[]) {
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
  const [shownId, setShownId] = useState<string | null>(null);
  const [wantedId, setWantedId] = useState<string | null>(null);
  const remaining = items.filter((item) => !skipped.has(item.id));
  const wanted = remaining.find((item) => item.id === wantedId);
  const current =
    wanted ??
    remaining.find((item) => item.id === shownId) ??
    remaining[0] ??
    null;
  // 렌더 중 이전 값 기억하기(React 권장 방식). 바뀔 때만 다시 그린다
  if (wanted) setWantedId(null);
  if ((current?.id ?? null) !== shownId) setShownId(current?.id ?? null);
  return {
    current,
    remaining: remaining.length,
    // 이번 방문에 아직 건너뛰지 않은 링크(정리할 링크 수를 셀 때 쓴다)
    remainingItems: remaining,
    skip: (id: string) => setSkipped((prev) => new Set(prev).add(id)),
    // 여러 개가 한꺼번에 바뀌었을 때(AI로 한 번에 정리, FEAT-021 AC-14) 보던 링크도 바뀌었으면 자리를 놓아 맨 앞부터 다시 본다
    release: (ids: string[]) =>
      setShownId((prev) => (prev && ids.includes(prev) ? null : prev)),
    show: (id: string) => {
      // 이번 방문에 건너뛴 링크라도 다시 저장(복구)했으면 보여 준다
      setSkipped((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setWantedId(id);
    },
  };
}
