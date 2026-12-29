import type { BookmarkThumbnailsService } from "./bookmark-thumbnails.service.js";
import type { BookmarkRecord } from "./bookmarks.repository.js";
import type { BookmarkResponse } from "./dto/bookmark-response.dto.js";
import { instagramDisplayTitle } from "./lib/instagram-title.js";
import { memoPreview, memoTitle } from "./lib/memo.js";
import { siteName } from "./lib/site-name.js";

const UNTITLED_IMAGE = "이미지";

// 링크 응답 하나. 내 링크(FEAT-002)와 버킷 안 링크(FEAT-016 AC-12)가 같은 모양을 쓴다
export function toBookmarkResponse(
  bookmark: BookmarkRecord,
  thumbnails: Pick<BookmarkThumbnailsService, "publicPath">,
): BookmarkResponse {
  return {
    id: bookmark.id,
    kind: bookmark.kind,
    url: bookmark.originalUrl,
    normalizedUrl: bookmark.normalizedUrl,
    bodyPreview: bookmark.body === null ? null : memoPreview(bookmark.body),
    bodyLength: bookmark.body?.length ?? null,
    createdAt: bookmark.createdAt.toISOString(),
    deletedAt: bookmark.deletedAt?.toISOString() ?? null,
    title: bookmark.title,
    displayTitle: displayTitle(bookmark),
    titleSource: titleSource(bookmark),
    categoryId: bookmark.categoryId,
    category: bookmark.category,
    tags: bookmark.tags,
    favorite: bookmark.favoritedAt !== null,
    buckets: bookmark.buckets,
    thumbnail: {
      status: bookmark.thumbnailStatus,
      url:
        bookmark.thumbnailStatus === "ready"
          ? thumbnails.publicPath(bookmark.thumbnailKey)
          : null,
      sourceUrl:
        bookmark.thumbnailSource === "upload"
          ? null
          : bookmark.thumbnailSourceUrl,
    },
    faviconUrl: bookmark.faviconUrl,
  };
}

// FEAT-011 AC-04. 표시 제목을 무엇으로 만들었는지(사이트 이름이면 화면이 "제목 넣기"를 보여 준다)
export function titleSource(
  bookmark: BookmarkRecord,
): BookmarkResponse["titleSource"] {
  if (bookmark.title) return "user";
  if (bookmark.body !== null) return "body";
  return bookmark.pageTitle &&
    bookmark.originalUrl &&
    instagramDisplayTitle(bookmark.pageTitle, bookmark.originalUrl)
    ? "page"
    : "site";
}

// FEAT-010 AC-07·17·18·19. 넣은 제목 → og:title → 사이트 이름(짧은 주소면 따라간 마지막 주소 기준)
export function displayTitle(
  bookmark: Pick<
    BookmarkRecord,
    "title" | "pageTitle" | "originalUrl" | "resolvedUrl"
  > & { body?: string | null },
): string {
  if (bookmark.title) return bookmark.title;
  if (bookmark.body) return memoTitle(bookmark.body);
  if (bookmark.originalUrl === null) return UNTITLED_IMAGE;
  return (
    (bookmark.pageTitle
      ? instagramDisplayTitle(bookmark.pageTitle, bookmark.originalUrl) || null
      : null) ??
    siteName(bookmark.resolvedUrl ?? bookmark.originalUrl) ??
    bookmark.originalUrl
  );
}
