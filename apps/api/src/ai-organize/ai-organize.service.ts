import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { displayTitle, titleSource } from "../bookmarks/bookmark-response.js";
import type { BookmarkRecord } from "../bookmarks/bookmarks.repository.js";
import { CategoriesService } from "../categories/categories.service.js";
import { ApiException } from "../common/api-error.js";
import {
  AiOrganizeRepository,
  type CategoryChoice,
  ChosenCategoryMissingError,
} from "./ai-organize.repository.js";
import { CategorySuggester } from "./category-suggester.js";
import { cleanSuggestions } from "./lib/clean-suggestions.js";
import { kstDay } from "./lib/kst-day.js";
import { isMixedHost, siteHost } from "./lib/site-host.js";

export const MAX_ORGANIZE_ITEMS = 50;
export const DAILY_LIMIT = 5;
export const TOTAL_DAILY_LIMIT = 200;
const AI_TIMEOUT_MS = 20_000;
const MAX_SENT_TITLE = 200;
// 같은 사이트 링크가 이만큼은 있어야 "전에 넣은 곳"으로 추천한다
const MIN_HISTORY = 2;
const USAGE_KEEP_MS = 30 * 24 * 60 * 60 * 1000;

const LIMIT_MESSAGE = "오늘은 다 썼어요. 내일 다시 쓸 수 있어요.";
const UNAVAILABLE_MESSAGE = "지금은 정리하지 못했어요. 바뀐 것은 없어요.";
const CATEGORY_MISSING_MESSAGE = "카테고리를 찾을 수 없어요.";

const logger = new Logger("AiOrganize");

export type SuggestedItem = {
  bookmark: BookmarkRecord;
  categoryId: string | null;
  source: "ai" | "history" | "none";
};

@Injectable()
export class AiOrganizeService {
  constructor(
    private readonly repo: AiOrganizeRepository,
    private readonly suggester: CategorySuggester,
    private readonly categories: CategoriesService,
  ) {}

  async status(
    userId: string,
  ): Promise<{ enabled: boolean; remainingToday: number }> {
    if (!this.suggester.enabled) return { enabled: false, remainingToday: 0 };
    return { enabled: true, remainingToday: await this.remaining(userId) };
  }

  // AC-03~07·10·11. 제안만 하고 아무것도 바꾸지 않는다. 제안은 저장하지 않는다
  async suggest(
    userId: string,
    signal: AbortSignal,
  ): Promise<{
    items: SuggestedItem[];
    moreCount: number;
    remainingToday: number;
  }> {
    if (!this.suggester.enabled) throw unavailable();
    const [{ items, total }, { items: categories }] = await Promise.all([
      this.repo.listUncategorized(userId, MAX_ORGANIZE_ITEMS),
      this.categories.list(userId),
    ]);
    const byAi =
      categories.length > 0
        ? await this.askAi(userId, items, categories, signal)
        : new Map<string, string>();
    const rest = items.filter((b) => !byAi.has(b.id));
    const byHistory = await this.fromHistory(userId, rest);
    return {
      items: items.map((bookmark) => {
        const ai = byAi.get(bookmark.id);
        if (ai) return { bookmark, categoryId: ai, source: "ai" };
        const history = byHistory.get(bookmark.id);
        if (history)
          return { bookmark, categoryId: history, source: "history" };
        return { bookmark, categoryId: null, source: "none" };
      }),
      moreCount: total - items.length,
      remainingToday: await this.remaining(userId),
    };
  }

  async apply(
    userId: string,
    choices: CategoryChoice[],
  ): Promise<CategoryChoice[]> {
    try {
      return await this.repo.apply(userId, choices);
    } catch (error) {
      if (error instanceof ChosenCategoryMissingError) {
        throw new ApiException(
          HttpStatus.NOT_FOUND,
          "NOT_FOUND",
          CATEGORY_MISSING_MESSAGE,
        );
      }
      throw error;
    }
  }

  undo(userId: string, choices: CategoryChoice[]): Promise<number> {
    return this.repo.undo(userId, choices);
  }

  // 매일 03:10 KST(만료 토큰 정리 뒤). 여러 서버가 같이 돌아도 삭제라 결과는 같다
  @Cron("10 18 * * *", { name: "ai-usage-cleanup", timeZone: "UTC" })
  async cleanUp(now = new Date()): Promise<void> {
    try {
      await this.repo.deleteUsagesBefore(
        kstDay(new Date(now.getTime() - USAGE_KEEP_MS)),
      );
    } catch (error) {
      logger.error(
        "ai usage cleanup failed",
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  // 링크 ID → 카테고리 ID
  private async askAi(
    userId: string,
    items: BookmarkRecord[],
    categories: { id: string; name: string }[],
    signal: AbortSignal,
  ): Promise<Map<string, string>> {
    const links = items.filter(hasTitle);
    if (links.length === 0) return new Map();
    const day = kstDay(new Date());
    if ((await this.repo.totalUsed(day)) >= TOTAL_DAILY_LIMIT) {
      logger.warn("total daily limit reached");
      throw unavailable();
    }
    if ((await this.repo.use(userId, day, DAILY_LIMIT)) === null) {
      throw new ApiException(
        HttpStatus.TOO_MANY_REQUESTS,
        "AI_DAILY_LIMIT",
        LIMIT_MESSAGE,
      );
    }
    try {
      const raw = await this.suggester.suggest(
        {
          categories: categories.map((c) => c.name),
          links: links.map((b) => ({
            title: cutTitle(displayTitle(b)),
            site: siteHost(b.resolvedUrl ?? b.originalUrl),
            tags: b.tags.map((t) => t.name),
          })),
        },
        AbortSignal.any([signal, AbortSignal.timeout(AI_TIMEOUT_MS)]),
      );
      return new Map(
        [...cleanSuggestions(raw, links.length, categories.length)].map(
          ([link, category]) => [links[link].id, categories[category].id],
        ),
      );
    } catch (error) {
      // 사용자가 닫은 요청은 이미 AI를 불렀으므로 횟수에 둔다
      if (!signal.aborted) {
        await this.repo.giveBack(userId, day);
        logger.warn(
          `suggest failed: ${error instanceof Error ? `${error.name}: ${error.message}` : "unknown"}`,
        );
      }
      throw unavailable();
    }
  }

  // AC-05. 같은 사이트 링크가 가장 많은 카테고리. 1등이 둘이면 추천하지 않는다
  private async fromHistory(
    userId: string,
    items: BookmarkRecord[],
  ): Promise<Map<string, string>> {
    const hostOf = new Map(
      items
        .filter((b) => b.kind === "link")
        .map((b) => [b.id, siteHost(b.normalizedUrl)] as const)
        .filter(([, host]) => host && !isMixedHost(host)),
    );
    const counts = await this.repo.countByHost(userId, [
      ...new Set(hostOf.values()),
    ]);
    const best = new Map<
      string,
      { categoryId: string | null; count: number }
    >();
    for (const { host, categoryId, count } of counts) {
      const current = best.get(host);
      if (!current || count > current.count) {
        best.set(host, { categoryId, count });
      } else if (count === current.count) {
        best.set(host, { categoryId: null, count });
      }
    }
    const picked = new Map<string, string>();
    for (const [id, host] of hostOf) {
      const top = best.get(host);
      if (top?.categoryId && top.count >= MIN_HISTORY) {
        picked.set(id, top.categoryId);
      }
    }
    return picked;
  }

  private async remaining(userId: string): Promise<number> {
    const used = await this.repo.usedCount(userId, kstDay(new Date()));
    return Math.max(0, DAILY_LIMIT - used);
  }
}

// AC-04. 사이트 이름만 아는 링크와 메모·이미지는 AI에 보내지 않는다
function hasTitle(b: BookmarkRecord): boolean {
  return b.kind === "link" && titleSource(b) !== "site";
}

// 이모지 등 두 칸짜리 글자의 가운데를 자르지 않는다
function cutTitle(title: string): string {
  return title.slice(0, MAX_SENT_TITLE).replace(/[\uD800-\uDBFF]$/, "");
}

function unavailable(): ApiException {
  return new ApiException(
    HttpStatus.SERVICE_UNAVAILABLE,
    "AI_UNAVAILABLE",
    UNAVAILABLE_MESSAGE,
  );
}
