// 로고 워드마크(ADR-016, 2026-12-01 갱신): SUIT Bold "keepio", i 점 자리에 초록 북마크. 마침표 없음.
// 홈 v3 시안의 로고와 같다. 글꼴은 앱 글꼴(SUIT, layout의 --font-suit)을 그대로 쓰고 굵기만 700.
// 글자는 currentColor(라이트 잉크·다크 밝은 글자), 북마크는 --logo-mark(라이트 #3F7A2E·다크 #B4E1A5)
export function KeepioWordmark({
  size = 24,
  className = "",
}: {
  // 글자 크기(px)
  size?: number;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label="keepio"
      className={`inline-flex items-baseline leading-none font-bold ${className}`}
      style={{ fontSize: size, letterSpacing: "-0.02em" }}
    >
      <span aria-hidden="true">keep</span>
      <span aria-hidden="true" className="relative inline-block">
        ı
        <svg
          viewBox="0 0 11 13"
          className="absolute left-1/2 -translate-x-1/2"
          style={{ top: "-0.05em", width: "0.23em", height: "0.26em" }}
        >
          <path
            d="M0 0h11v13L5.5 9.2 0 13z"
            style={{ fill: "var(--logo-mark)" }}
          />
        </svg>
      </span>
      <span aria-hidden="true">o</span>
    </span>
  );
}

// 작은 마크(사이드바 접힘·파비콘과 같은 모양): 잉크 바탕 + 초록 북마크
export function KeepioIcon({
  size = 24,
  className = "",
  tile = true,
}: {
  size?: number;
  className?: string;
  // false면 바탕 타일 없이 북마크만(접힌 사이드바처럼 화면 안에 놓일 때)
  tile?: boolean;
}) {
  return (
    <svg
      role="img"
      aria-label="keepio"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
    >
      {tile && (
        <rect
          width="32"
          height="32"
          rx="7"
          style={{ fill: "var(--logo-tile)" }}
        />
      )}
      <path
        d="M10.5 7.5h11v17l-5.5-3.8-5.5 3.8z"
        style={{
          fill: tile ? "var(--logo-mark-on-tile)" : "var(--logo-mark)",
        }}
      />
    </svg>
  );
}
