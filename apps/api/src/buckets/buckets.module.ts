import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { BookmarksModule } from "../bookmarks/bookmarks.module.js";
import {
  BucketItemsController,
  BucketsController,
} from "./buckets.controller.js";
import { BucketsRepository } from "./buckets.repository.js";
import { BucketsService } from "./buckets.service.js";

// FEAT-016 버킷(ADR-018·023)
@Module({
  imports: [AuthModule, BookmarksModule],
  controllers: [BucketsController, BucketItemsController],
  providers: [BucketsService, BucketsRepository],
})
export class BucketsModule {}
