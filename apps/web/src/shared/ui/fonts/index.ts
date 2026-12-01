import localFont from "next/font/local";

// 앱 글꼴 SUIT(가변, 100~900, OFL — SUIT-OFL.txt). 디자인 캔버스 시안이 모두 SUIT라 화면도 같게 한다(2026-12-01).
// 원본 파일을 그대로 둔다(약 610KB, 한글 포함). 로고 워드마크도 이 글꼴의 Bold(700)를 쓴다
export const suit = localFont({
  src: "./SUIT-Variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-suit",
});
