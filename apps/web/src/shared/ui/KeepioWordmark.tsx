// 로고 워드마크(ADR-016, 2026-11-22 개정): 본문과 같은 SUIT "keepıo",
// 점 없는 ı 위에 북마크. 마침표 없음. 글꼴을 따로 받지 않아 로고가 늦게 뜨지 않는다.
// 글자는 currentColor(라이트 잉크·다크 밝은 글자),
// 북마크는 --logo-mark(라이트 #3F7A2E 진한 초록·다크 #B4E1A5 맑은 초록).
// 맑은 초록을 흰 배경에 쓰면 1.47:1이라 거의 보이지 않아 모드별로 농도를 나눈다.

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
          // 점 자리에 앉도록 ı 머리 바로 위. 글자 크기를 바꿔도 비율이 따라가게 em으로 잡는다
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

// 작은 마크(사이드바 접힘·파비콘과 같은 모양): 잉크 타일 + 맑은 초록 북마크(어두운 면 위라 10.9:1)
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
