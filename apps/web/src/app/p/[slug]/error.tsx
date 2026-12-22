"use client";

import { PublicMessage } from "@/features/publications";

// FEAT-018 AC-13. 서버 장애를 "볼 수 없는 페이지"로 알리지 않는다
export default function SharedPageError({ retry }: { retry: () => void }) {
  return (
    <PublicMessage
      title="페이지를 불러오지 못했어요"
      description="잠시 뒤 다시 시도해 주세요."
      action={
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-11 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground focus-visible:focus-ring"
        >
          다시 시도
        </button>
      }
    />
  );
}
