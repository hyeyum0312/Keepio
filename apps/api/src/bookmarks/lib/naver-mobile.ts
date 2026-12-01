// FEAT-010 AC-20(2026-12-01). 네이버(블로그·스마트스토어·카페 등)는 PC 페이지가 서버 요청을 막거나
// 내용을 iframe 안에 두어 제목·대표 이미지를 못 읽는 일이 많다. 같은 글의 모바일 페이지(m.)는 읽힌다(사용자 확인).
// 미리보기를 받을 때만 이 주소를 쓴다. 저장 주소·중복 판단·열 때 쓰는 주소는 바꾸지 않는다.
// 네이버가 아니거나 이미 모바일 주소면 null
export function naverMobileUrl(raw: string): string | null {
  const url = URL.parse(raw);
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (host !== "naver.com" && !host.endsWith(".naver.com")) return null;
  const bare = host.startsWith("www.") ? host.slice(4) : host;
  if (bare.startsWith("m.") || bare.includes(".m.")) return null;
  url.hostname = `m.${bare}`;
  return url.href;
}
