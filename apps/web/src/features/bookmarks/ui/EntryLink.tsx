import type { BookmarkResponse } from "@keepio/api-client";

// FEAT-014 AC-07. 항목을 여는 곳: 링크는 원본을 새 탭으로, 메모·이미지는 수정 모달(onOpen).
// onOpen이 없으면(휴지통) 누를 수 없는 글자로 둔다
export function EntryLink({
  bookmark: b,
  onOpen,
  className = "",
  children,
}: {
  bookmark: Pick<BookmarkResponse, "url">;
  onOpen?: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  if (b.url !== null) {
    return (
      <a
        href={b.url}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }
  if (!onOpen) return <span className={className}>{children}</span>;
  return (
    <button type="button" onClick={onOpen} className={`text-left ${className}`}>
      {children}
    </button>
  );
}
