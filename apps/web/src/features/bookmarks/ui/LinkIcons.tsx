// 링크 화면의 작은 선 아이콘(24px 격자, 선 1.6px). 장식이라 aria-hidden.
// 홈의 HomeIcon과 같은 격자·선 굵기(기능 경계 때문에 따로 둔다)
const PATHS = {
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  chevron: "M6 9l6 6 6-6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  list: "M4 6h16M4 12h16M4 18h16",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  pencil: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  // FEAT-014. 저장 칸의 메모 표시
  note: "M5 4h14v16H5zM8.5 9h7M8.5 12.5h7M8.5 16h4",
  image: "M4 5h16v14H4zM4 15l4-4 5 5 3-3 4 4",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  share: "M12 15V4M8 8l4-4 4 4M5 13v6h14v-6",
  // FEAT-008. 목록 줄의 카테고리 칩
  folder: "M3 7h6l2 2h10v10H3z",
  // FEAT-016. 목록 줄의 버킷 알약(카테고리 폴더와 모양으로 구분)
  bucket:
    "M5 9h14l-1.6 10.2a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8zM8.5 9a3.5 3.5 0 0 1 7 0",
  info: "M12 11v5M12 8h.01M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  "arrow-up": "M12 19V5M6 11l6-6 6 6",
  "arrow-down": "M12 5v14M6 13l6 6 6-6",
  "to-top": "M12 20V8M6 13l6-6 6 6M5 4h14",
  compare: "M4 5h7v14H4zM13 5h7v14h-7z",
  "folder-plus": "M3 7h6l2 2h10v10H3zM12 12v5M9.5 14.5h5",
  "folder-minus": "M3 7h6l2 2h10v10H3zM9.5 14.5h5",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  back: "M15 6l-6 6 6 6",
} as const;

export function LinkIcon({
  name,
  size = 18,
}: {
  name: keyof typeof PATHS;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" || name === "grip" ? 3 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
