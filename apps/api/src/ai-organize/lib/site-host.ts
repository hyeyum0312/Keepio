// 규칙 추천(AC-05)과 AI에 보내는 사이트 이름(AC-04)이 쓰는 호스트. www.·m.은 뺀다.
// 저장된 주소에서 같은 값을 뽑는 SQL이 ai-organize.repository.ts에 있다. 함께 고친다
export function siteHost(url: string | null): string {
  return URL.parse(url ?? "")?.hostname.replace(/^(www|m)\./, "") ?? "";
}

// 여러 사람이 온갖 주제를 올리는 곳. 전에 넣은 카테고리가 다음 링크의 주제를 알려 주지 않는다
const MIXED_HOSTS = new Set([
  "youtube.com",
  "youtu.be",
  "instagram.com",
  "threads.net",
  "threads.com",
  "x.com",
  "twitter.com",
  "facebook.com",
  "tiktok.com",
  "pinterest.com",
  "pin.it",
  "reddit.com",
  "medium.com",
  "velog.io",
  "brunch.co.kr",
  "blog.naver.com",
  "cafe.naver.com",
  "post.naver.com",
  "naver.me",
  "bit.ly",
]);

export function isMixedHost(host: string): boolean {
  return MIXED_HOSTS.has(host);
}
