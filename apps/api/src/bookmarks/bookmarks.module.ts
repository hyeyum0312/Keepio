import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { CategoriesModule } from "../categories/categories.module.js";
import { BookmarkFilesController } from "./bookmark-files.controller.js";
import { BookmarkThumbnailsService } from "./bookmark-thumbnails.service.js";
import { BookmarksController } from "./bookmarks.controller.js";
import { BookmarksRepository } from "./bookmarks.repository.js";
import { BookmarksService } from "./bookmarks.service.js";
import {
  LinkPreviewFetcher,
  SafeLinkPreviewFetcher,
} from "./link-preview.fetcher.js";
import { ThumbnailStorage } from "./thumbnail.storage.js";

@Module({
  imports: [AuthModule, CategoriesModule],
  controllers: [BookmarksController, BookmarkFilesController],
  providers: [
    BookmarksService,
    BookmarksRepository,
    BookmarkThumbnailsService,
    ThumbnailStorage,
    { provide: LinkPreviewFetcher, useClass: SafeLinkPreviewFetcher },
  ],
  // FEAT-016. 버킷 안 링크 응답이 썸네일 주소를 같은 방식으로 만든다
  // FEAT-019. 탈퇴할 때 썸네일 파일을 지운다
  exports: [BookmarkThumbnailsService, ThumbnailStorage],
})
export class BookmarksModule {}
