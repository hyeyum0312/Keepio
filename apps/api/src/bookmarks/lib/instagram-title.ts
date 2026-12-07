// 인스타그램이 자동 제목에 넣는 서비스 문구는 표시할 때만 뺀다. 원본 pageTitle과 사용자 제목은 그대로 둔다.
export function instagramDisplayTitle(title: string, url: string): string {
  let hostname: string;
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return title;
  }
  if (hostname !== "instagram.com" && hostname !== "www.instagram.com") {
    return title;
  }
  return title
    .replace(/instagram의/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}
