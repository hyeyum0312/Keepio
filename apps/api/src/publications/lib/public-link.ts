import { displayTitle } from "../../bookmarks/bookmark-response.js";
import type { BookmarkThumbnailsService } from "../../bookmarks/bookmark-thumbnails.service.js";
import type { PublicPageItemResponse } from "../dto/publication.dto.js";
import type { PublicItemRecord } from "../publications.repository.js";

// FEAT-018 AC-08~10. 공개해도 되는 값만 골라 새로 만든다.
// 내 링크 응답(toBookmarkResponse)은 ID·카테고리·태그가 들어 있어 여기에 쓰지 않는다
export function toPublicLink(
  { bookmark, note }: PublicItemRecord,
  showNotes: boolean,
  thumbnails: Pick<BookmarkThumbnailsService, "publicPath">,
): PublicPageItemResponse {
  // 조회에서 링크만 고른다(PUBLIC_BOOKMARK_WHERE). DB CHECK로 링크에는 늘 주소가 있다
  const url = bookmark.originalUrl;
  if (url === null) throw new Error("공유 페이지에 링크가 아닌 항목이 섞였다");
  return {
    url: withoutCredentials(url),
    title: displayTitle(bookmark),
    siteHost: siteHost(url),
    thumbnail: publicThumbnail(bookmark, thumbnails),
    faviconUrl: bookmark.faviconUrl,
    note: showNotes ? note : null,
  };
}

// 직접 올린 썸네일도 보인다(ADR-027). 다만 바꾸기 전의 원본 이미지 주소는 주지 않는다(내 링크 응답과 같다)
function publicThumbnail(
  bookmark: PublicItemRecord["bookmark"],
  thumbnails: Pick<BookmarkThumbnailsService, "publicPath">,
): PublicPageItemResponse["thumbnail"] {
  const url =
    bookmark.thumbnailStatus === "ready"
      ? thumbnails.publicPath(bookmark.thumbnailKey)
      : null;
  const sourceUrl =
    bookmark.thumbnailSource === "upload" ? null : bookmark.thumbnailSourceUrl;
  return url || sourceUrl ? { url, sourceUrl } : null;
}

// https://아이디:비밀번호@… 형태로 저장한 주소의 로그인 정보는 공개하지 않는다
function withoutCredentials(url: string): string {
  const parsed = URL.parse(url);
  if (!parsed || (!parsed.username && !parsed.password)) return url;
  parsed.username = "";
  parsed.password = "";
  return parsed.href;
}

function siteHost(url: string): string {
  return URL.parse(url)?.hostname.replace(/^www\./, "") ?? "";
}
