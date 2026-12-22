import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { BookmarksModule } from "../bookmarks/bookmarks.module.js";
import {
  BucketPublicationController,
  PublicationsController,
  PublicPagesController,
} from "./publications.controller.js";
import { PublicationsRepository } from "./publications.repository.js";
import { PublicationsService } from "./publications.service.js";

// FEAT-018 공유 페이지(ADR-025)
@Module({
  imports: [AuthModule, BookmarksModule],
  controllers: [
    BucketPublicationController,
    PublicationsController,
    PublicPagesController,
  ],
  providers: [PublicationsService, PublicationsRepository],
})
export class PublicationsModule {}
