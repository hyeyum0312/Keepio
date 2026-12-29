import { HttpStatus, Injectable } from "@nestjs/common";
import { ApiException } from "../common/api-error.js";
import { isUuid } from "../bookmarks/lib/cursor.js";
import { displayTitle } from "../bookmarks/bookmark-response.js";
import { nameGroup } from "../categories/lib/sort-categories.js";
import type { BucketItemSort, BucketSort } from "./dto/bucket.dto.js";
import {
  BookmarkMissingError,
  BucketItemLimitError,
  BucketItemMissingError,
  type BucketItemRecord,
  BucketLimitError,
  BucketMissingError,
  BucketOrderConflictError,
  type BucketRecord,
  BucketsRepository,
} from "./buckets.repository.js";
import {
  MAX_BUCKET_DESCRIPTION,
  MAX_BUCKET_NOTE,
  MAX_BUCKETS_PER_USER,
  MAX_ITEMS_PER_BUCKET,
  toBucketTitle,
  toOptionalText,
} from "./lib/bucket-text.js";

const TITLE_INVALID_MESSAGE = "버킷 이름은 1~40자로 입력해 주세요.";
const DESCRIPTION_TOO_LONG_MESSAGE = "상세정보는 200자까지 입력할 수 있어요.";
const NOTE_TOO_LONG_MESSAGE = "메모는 500자까지 입력할 수 있어요.";
const NOTHING_TO_UPDATE_MESSAGE = "고칠 내용을 보내 주세요.";
const BUCKET_NOT_FOUND_MESSAGE = "버킷을 찾을 수 없어요.";
const BOOKMARK_NOT_FOUND_MESSAGE =
  "링크를 찾을 수 없어요. 목록을 새로고침해 주세요.";
const ITEM_NOT_FOUND_MESSAGE = "이 버킷에 없는 링크예요.";
const BUCKET_LIMIT_MESSAGE = "버킷은 200개까지 만들 수 있어요.";
const ITEM_LIMIT_MESSAGE = "버킷 하나에 링크는 500개까지 넣을 수 있어요.";
const ORDER_CONFLICT_MESSAGE =
  "다른 곳에서 버킷이 바뀌었어요. 최신 목록을 불러왔어요.";

const collator = new Intl.Collator("ko");

function validation(message: string): ApiException {
  return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", message);
}

function bucketNotFound(): ApiException {
  return new ApiException(
    HttpStatus.NOT_FOUND,
    "NOT_FOUND",
    BUCKET_NOT_FOUND_MESSAGE,
  );
}

function bookmarkNotFound(): ApiException {
  return new ApiException(
    HttpStatus.NOT_FOUND,
    "BOOKMARK_NOT_FOUND",
    BOOKMARK_NOT_FOUND_MESSAGE,
  );
}

function itemNotFound(): ApiException {
  return new ApiException(
    HttpStatus.NOT_FOUND,
    "BUCKET_ITEM_NOT_FOUND",
    ITEM_NOT_FOUND_MESSAGE,
  );
}

// 다른 사용자의 버킷과 형식이 틀린 ID는 없는 버킷과 같다(AC-26)
function requireUuid(id: string): void {
  if (!isUuid(id)) throw bucketNotFound();
}

// AC-02. 이름순: 카테고리와 같은 규칙(한글 → 영문 → 숫자 → 그 밖, 같은 종류 안에서 한국어 순)
export function compareBucketTitles(
  a: { title: string },
  b: { title: string },
): number {
  const group = nameGroup(a.title) - nameGroup(b.title);
  return group !== 0 ? group : collator.compare(a.title, b.title);
}

// AC-12·13. manual은 버킷 안 직접 순서, 같은 위치면 넣은 순서
export function sortBucketItems(
  items: BucketItemRecord[],
  sort: BucketItemSort,
): BucketItemRecord[] {
  // 한 번에 넣은 링크는 넣은 시각이 같다. 그때는 넣은 순서(맨 뒤에 붙은 자리)로 가른다
  const byAdded = (a: BucketItemRecord, b: BucketItemRecord) =>
    a.addedAt.getTime() - b.addedAt.getTime() ||
    a.position - b.position ||
    a.bookmark.id.localeCompare(b.bookmark.id);
  const sorted = [...items];
  switch (sort) {
    case "manual":
      return sorted.sort((a, b) => a.position - b.position || byAdded(a, b));
    case "added_asc":
      return sorted.sort(byAdded);
    case "added_desc":
      return sorted.sort((a, b) => byAdded(b, a));
    case "title":
      return sorted.sort(
        (a, b) =>
          collator.compare(
            displayTitle(a.bookmark),
            displayTitle(b.bookmark),
          ) || byAdded(a, b),
      );
  }
}

// AC-12. 제목·주소·메모 본문(FEAT-014)·태그·버킷 메모에서 찾는다(대소문자 무시)
export function matchesQuery(item: BucketItemRecord, q: string): boolean {
  const needle = q.trim().toLocaleLowerCase("ko");
  if (!needle) return true;
  const haystack = [
    displayTitle(item.bookmark),
    item.bookmark.originalUrl ?? "",
    item.bookmark.body ?? "",
    ...item.bookmark.tags.map((t) => t.name),
    item.note ?? "",
  ];
  return haystack.some((text) => text.toLocaleLowerCase("ko").includes(needle));
}

@Injectable()
export class BucketsService {
  constructor(private readonly buckets: BucketsRepository) {}

  async list(
    userId: string,
    sort: BucketSort,
    bookmarkIds?: string[],
  ): Promise<(BucketRecord & { containsCount?: number })[]> {
    const [items, counts] = await Promise.all([
      this.buckets.list(userId, sort === "created" ? "created" : "updated"),
      bookmarkIds ? this.buckets.containsCounts(userId, bookmarkIds) : null,
    ]);
    const sorted = sort === "name" ? items.sort(compareBucketTitles) : items;
    if (!counts) return sorted;
    return sorted.map((b) => ({ ...b, containsCount: counts.get(b.id) ?? 0 }));
  }

  async get(userId: string, id: string): Promise<BucketRecord> {
    requireUuid(id);
    const bucket = await this.buckets.findOwned(userId, id);
    if (!bucket) throw bucketNotFound();
    return bucket;
  }

  // FEAT-018 AC-05. 버킷 상세 화면용(메모 수 포함)
  async getDetail(
    userId: string,
    id: string,
  ): Promise<BucketRecord & { noteCount: number }> {
    const bucket = await this.get(userId, id);
    return { ...bucket, noteCount: await this.buckets.noteCount(id) };
  }

  // AC-03
  async create(
    userId: string,
    input: { title: string; description?: string | null },
  ): Promise<BucketRecord> {
    const title = toBucketTitle(input.title);
    if (!title) throw validation(TITLE_INVALID_MESSAGE);
    const description = toOptionalText(
      input.description,
      MAX_BUCKET_DESCRIPTION,
    );
    if (description === undefined) {
      throw validation(DESCRIPTION_TOO_LONG_MESSAGE);
    }
    const workspaceId = await this.buckets.personalWorkspaceId(userId);
    try {
      return await this.buckets.create(
        workspaceId,
        { title, description },
        MAX_BUCKETS_PER_USER,
      );
    } catch (error) {
      if (error instanceof BucketLimitError) {
        throw new ApiException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          "BUCKET_LIMIT",
          BUCKET_LIMIT_MESSAGE,
        );
      }
      throw error;
    }
  }

  // AC-04. 보낸 항목만
  async update(
    userId: string,
    id: string,
    input: {
      title?: string;
      description?: string | null;
      coverArt?: number | null;
    },
  ): Promise<BucketRecord> {
    requireUuid(id);
    const data: {
      title?: string;
      description?: string | null;
      coverArt?: number | null;
    } = {};
    if (input.title !== undefined) {
      const title = toBucketTitle(input.title);
      if (!title) throw validation(TITLE_INVALID_MESSAGE);
      data.title = title;
    }
    if (input.description !== undefined) {
      const description = toOptionalText(
        input.description,
        MAX_BUCKET_DESCRIPTION,
      );
      if (description === undefined) {
        throw validation(DESCRIPTION_TOO_LONG_MESSAGE);
      }
      data.description = description;
    }
    if (input.coverArt !== undefined) data.coverArt = input.coverArt;
    if (Object.keys(data).length === 0) {
      throw validation(NOTHING_TO_UPDATE_MESSAGE);
    }
    const updated = await this.buckets.update(userId, id, data);
    if (!updated) throw bucketNotFound();
    return updated;
  }

  // AC-05
  async remove(userId: string, id: string): Promise<void> {
    requireUuid(id);
    if (!(await this.buckets.remove(userId, id))) throw bucketNotFound();
  }

  // AC-12
  async listItems(
    userId: string,
    id: string,
    sort: BucketItemSort,
    q?: string,
  ): Promise<BucketItemRecord[]> {
    await this.get(userId, id);
    const items = await this.buckets.listItems(id);
    const filtered = q ? items.filter((item) => matchesQuery(item, q)) : items;
    return sortBucketItems(filtered, sort);
  }

  // AC-07·08
  async addItems(
    userId: string,
    bucketIds: string[],
    bookmarkIds: string[],
  ): Promise<{ bucketId: string; addedCount: number; skippedCount: number }[]> {
    try {
      return await this.buckets.addItems(
        userId,
        bucketIds,
        bookmarkIds,
        MAX_ITEMS_PER_BUCKET,
      );
    } catch (error) {
      throw this.toApiError(error);
    }
  }

  // AC-09
  async removeItems(
    userId: string,
    id: string,
    bookmarkIds: string[],
  ): Promise<number> {
    requireUuid(id);
    try {
      return await this.buckets.removeItems(userId, id, bookmarkIds);
    } catch (error) {
      throw this.toApiError(error);
    }
  }

  // AC-14
  async reorder(
    userId: string,
    id: string,
    bookmarkIds: string[],
  ): Promise<void> {
    requireUuid(id);
    try {
      await this.buckets.reorder(userId, id, bookmarkIds);
    } catch (error) {
      throw this.toApiError(error);
    }
  }

  // AC-15
  async setNote(
    userId: string,
    id: string,
    bookmarkId: string,
    input: string | null,
  ): Promise<string | null> {
    requireUuid(id);
    if (!isUuid(bookmarkId)) throw itemNotFound();
    const note = toOptionalText(input, MAX_BUCKET_NOTE);
    if (note === undefined) throw validation(NOTE_TOO_LONG_MESSAGE);
    try {
      const ok = await this.buckets.setNote(userId, id, bookmarkId, note);
      if (!ok) throw itemNotFound();
      return note;
    } catch (error) {
      throw this.toApiError(error);
    }
  }

  private toApiError(error: unknown): unknown {
    if (error instanceof BucketMissingError) return bucketNotFound();
    if (error instanceof BookmarkMissingError) return bookmarkNotFound();
    if (error instanceof BucketItemMissingError) return itemNotFound();
    if (error instanceof BucketItemLimitError) {
      return new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "BUCKET_ITEM_LIMIT",
        ITEM_LIMIT_MESSAGE,
      );
    }
    if (error instanceof BucketOrderConflictError) {
      return new ApiException(
        HttpStatus.CONFLICT,
        "BUCKET_ORDER_CONFLICT",
        ORDER_CONFLICT_MESSAGE,
      );
    }
    return error;
  }
}
