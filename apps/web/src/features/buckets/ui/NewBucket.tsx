"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBucketActions } from "../model/useBuckets";
import { BucketFormModal } from "./BucketFormModal";

// FEAT-016 AC-03·25. "+ 새 버킷" 버튼(목록 머리·점선 타일·홈 타일)과 만들기 모달. 만들면 그 버킷 상세로 간다
export function NewBucket({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className: string;
  // 화면 읽기 이름(내용이 아이콘뿐일 때)
  label?: string;
}) {
  const router = useRouter();
  const actions = useBucketActions();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      {open && (
        <BucketFormModal
          mode="create"
          onClose={() => setOpen(false)}
          onSubmit={async (input) => {
            const r = await actions.create(input);
            if (!r.ok) return r.message;
            router.push(`/buckets/${r.value.id}`);
            return null;
          }}
        />
      )}
    </>
  );
}
