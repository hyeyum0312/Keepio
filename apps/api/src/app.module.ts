import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { AccountModule } from "./account/account.module.js";
import { AiOrganizeModule } from "./ai-organize/ai-organize.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { BookmarksModule } from "./bookmarks/bookmarks.module.js";
import { BucketsModule } from "./buckets/buckets.module.js";
import { CategoriesModule } from "./categories/categories.module.js";
import { HealthModule } from "./health/health.module.js";
import { PublicationsModule } from "./publications/publications.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";

@Module({
  imports: [
    // 정기 작업(FEAT-003 만료 토큰 정리)
    ScheduleModule.forRoot(),
    PrismaModule,
    HealthModule,
    AuthModule,
    BookmarksModule,
    CategoriesModule,
    BucketsModule,
    PublicationsModule,
    AccountModule,
    AiOrganizeModule,
  ],
})
export class AppModule {}
