"use client";

import { AllLinks } from "@/features/bookmarks";
import { AddToBucketModal } from "./AddToBucketModal";

// 내 링크(LINK-01)에 "버킷에 추가" 모달을 붙인다(FEAT-016 AC-10). bookmarks는 buckets를 모르므로 여기서 조립한다
export function LinksWithBuckets() {
  return (
    <AllLinks
      renderAddToBucket={({ bookmarkIds, onClose }) => (
        <AddToBucketModal bookmarkIds={bookmarkIds} onClose={onClose} />
      )}
    />
  );
}
