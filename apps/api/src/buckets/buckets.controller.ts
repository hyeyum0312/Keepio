import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { type AuthUser, UserGuard } from "../auth/user.guard.js";
import { toBookmarkResponse } from "../bookmarks/bookmark-response.js";
import { BookmarkThumbnailsService } from "../bookmarks/bookmark-thumbnails.service.js";
import { ApiErrorResponse } from "../common/api-error.js";
import { toPublicationResponse } from "../publications/publication-record.js";
import type { BucketItemRecord, BucketRecord } from "./buckets.repository.js";
import { BucketsService } from "./buckets.service.js";
import {
  AddBucketItemsDto,
  AddBucketItemsResponse,
  BucketItemListResponse,
  BucketItemNoteResponse,
  type BucketItemResponse,
  BucketListResponse,
  BucketResponse,
  CreateBucketDto,
  ListBucketItemsQuery,
  ListBucketsQuery,
  RemoveBucketItemsDto,
  RemoveBucketItemsResponse,
  ReorderBucketDto,
  UpdateBucketDto,
  UpdateBucketItemDto,
} from "./dto/bucket.dto.js";

// FEAT-016. 버킷 소유는 개인 워크스페이스 기준(ADR-023)
@Controller("api/buckets")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class BucketsController {
  constructor(
    private readonly buckets: BucketsService,
    private readonly thumbnails: BookmarkThumbnailsService,
  ) {}

  // AC-02·10
  @Get()
  @ApiOkResponse({ type: BucketListResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListBucketsQuery,
  ): Promise<BucketListResponse> {
    const items = await this.buckets.list(
      user.id,
      query.sort,
      query.bookmarkIds,
    );
    return { items: items.map(toBucketResponse) };
  }

  // AC-03
  @Post()
  @ApiCreatedResponse({ type: BucketResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorResponse,
    description: "BUCKET_LIMIT: 버킷 200개 초과",
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBucketDto,
  ): Promise<BucketResponse> {
    return toBucketResponse(await this.buckets.create(user.id, dto));
  }

  @Get(":id")
  @ApiOkResponse({ type: BucketResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async get(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ): Promise<BucketResponse> {
    return toBucketResponse(await this.buckets.getDetail(user.id, id));
  }

  // AC-04
  @Patch(":id")
  @ApiOkResponse({ type: BucketResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateBucketDto,
  ): Promise<BucketResponse> {
    return toBucketResponse(await this.buckets.update(user.id, id, dto));
  }

  // AC-05. 링크는 내 링크에 그대로 남는다
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: "버킷과 순서·버킷 메모만 지운다" })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.buckets.remove(user.id, id);
  }

  // AC-12. 휴지통 링크는 빠진다
  @Get(":id/items")
  @ApiOkResponse({ type: BucketItemListResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async listItems(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Query() query: ListBucketItemsQuery,
  ): Promise<BucketItemListResponse> {
    const items = await this.buckets.listItems(
      user.id,
      id,
      query.sort,
      query.q,
    );
    return { items: items.map((item) => this.toItemResponse(item)) };
  }

  // AC-09. 연결만 지운다(DELETE 본문을 피해 POST)
  @Post(":id/items/remove")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: RemoveBucketItemsResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async removeItems(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: RemoveBucketItemsDto,
  ): Promise<RemoveBucketItemsResponse> {
    return {
      removedCount: await this.buckets.removeItems(
        user.id,
        id,
        dto.bookmarkIds,
      ),
    };
  }

  // AC-14
  @Put(":id/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: "새 순서로 저장" })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  @ApiConflictResponse({
    type: ApiErrorResponse,
    description: "BUCKET_ORDER_CONFLICT: 보낸 목록이 지금 버킷과 다르다",
  })
  reorder(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: ReorderBucketDto,
  ) {
    return this.buckets.reorder(user.id, id, dto.bookmarkIds);
  }

  // AC-15
  @Patch(":id/items/:bookmarkId")
  @ApiOkResponse({ type: BucketItemNoteResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async setNote(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Param("bookmarkId") bookmarkId: string,
    @Body() dto: UpdateBucketItemDto,
  ): Promise<BucketItemNoteResponse> {
    const note = await this.buckets.setNote(user.id, id, bookmarkId, dto.note);
    return { bookmarkId, note };
  }

  private toItemResponse(item: BucketItemRecord): BucketItemResponse {
    return {
      bookmark: toBookmarkResponse(item.bookmark, this.thumbnails),
      position: item.position,
      note: item.note,
      addedAt: item.addedAt.toISOString(),
    };
  }
}

// AC-07. 여러 버킷에 한 번에 넣는다(내 링크 "버킷에 추가", 버킷 상세 "+ 링크 추가")
@Controller("api/bucket-items")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class BucketItemsController {
  constructor(private readonly buckets: BucketsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AddBucketItemsResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  @ApiUnprocessableEntityResponse({
    type: ApiErrorResponse,
    description: "BUCKET_ITEM_LIMIT: 버킷당 링크 500개 초과",
  })
  async add(
    @CurrentUser() user: AuthUser,
    @Body() dto: AddBucketItemsDto,
  ): Promise<AddBucketItemsResponse> {
    return {
      results: await this.buckets.addItems(
        user.id,
        dto.bucketIds,
        dto.bookmarkIds,
      ),
    };
  }
}

function toBucketResponse(
  bucket: BucketRecord & { containsCount?: number; noteCount?: number },
): BucketResponse {
  return {
    id: bucket.id,
    title: bucket.title,
    description: bucket.description,
    coverArt: bucket.coverArt,
    itemCount: bucket.itemCount,
    createdAt: bucket.createdAt.toISOString(),
    updatedAt: bucket.updatedAt.toISOString(),
    publication: bucket.publication
      ? toPublicationResponse(bucket.publication)
      : null,
    ...(bucket.noteCount === undefined ? {} : { noteCount: bucket.noteCount }),
    ...(bucket.containsCount === undefined
      ? {}
      : { containsCount: bucket.containsCount }),
  };
}
