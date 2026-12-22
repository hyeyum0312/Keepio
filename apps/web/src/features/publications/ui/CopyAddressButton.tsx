"use client";

import { useEffect, useState } from "react";

const COPIED_MS = 2000;

// FEAT-018 AC-06. 공유 주소 복사. 누르면 2초 동안 "복사했어요". 복사가 막히면 부른 쪽이 안내한다
export function CopyAddressButton({
  address,
  label = "주소 복사",
  name,
  className,
  onFail,
}: {
  address: string;
  label?: string;
  // 여러 줄에 같은 버튼이 있을 때 화면 읽기에 붙일 페이지 이름
  name?: string;
  className: string;
  onFail: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      onFail();
    }
  }

  return (
    <button type="button" onClick={() => void copy()} className={className}>
      <span aria-live="polite">{copied ? "복사했어요" : label}</span>
      {name && <span className="sr-only">: {name}</span>}
    </button>
  );
}
