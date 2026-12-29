import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { BookmarksModule } from "../bookmarks/bookmarks.module.js";
import { CategoriesModule } from "../categories/categories.module.js";
import { loadEnv } from "../config/env.js";
import { AiOrganizeController } from "./ai-organize.controller.js";
import { AiOrganizeRepository } from "./ai-organize.repository.js";
import { AiOrganizeService } from "./ai-organize.service.js";
import {
  CategorySuggester,
  DisabledCategorySuggester,
} from "./category-suggester.js";
import { ClaudeCategorySuggester } from "./claude-category-suggester.js";
import { FakeCategorySuggester } from "./fake-category-suggester.js";

@Module({
  imports: [AuthModule, BookmarksModule, CategoriesModule],
  controllers: [AiOrganizeController],
  providers: [
    AiOrganizeService,
    AiOrganizeRepository,
    { provide: CategorySuggester, useFactory: createSuggester },
  ],
})
export class AiOrganizeModule {}

// AC-13. 가짜가 켜져 있으면 키가 있어도 실제 AI를 부르지 않는다
function createSuggester(): CategorySuggester {
  const { aiFake, anthropicApiKey } = loadEnv();
  if (aiFake) return new FakeCategorySuggester();
  return anthropicApiKey
    ? new ClaudeCategorySuggester(anthropicApiKey)
    : new DisabledCategorySuggester();
}
