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
  return {
    url: withoutCredentials(bookmark.originalUrl),
    title: displayTitle(bookmark),
    siteHost: siteHost(bookmark.originalUrl),
    thumbnail: publicThumbnail(bookmark, thumbnails),
    faviconUrl: bookmark.faviconUrl,
    note: showNotes ? note : null,
  };
}

// 직접 올린 썸네일은 캡처에 개인정보가 섞일 수 있어 보이지 않는다(ADR-014 4번, ADR-025 4번)
function publicThumbnail(
  bookmark: PublicItemRecord["bookmark"],
  thumbnails: Pick<BookmarkThumbnailsService, "publicPath">,
): PublicPageItemResponse["thumbnail"] {
  if (bookmark.thumbnailSource === "upload") return null;
  const url =
    bookmark.thumbnailStatus === "ready"
      ? thumbnails.publicPath(bookmark.thumbnailKey)
      : null;
  const sourceUrl = bookmark.thumbnailSourceUrl;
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
