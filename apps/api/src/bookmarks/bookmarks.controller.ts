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
  Res,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import type { Response } from "express";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { type AuthUser, UserGuard } from "../auth/user.guard.js";
import { ApiErrorResponse } from "../common/api-error.js";
import type { BookmarkRecord } from "./bookmarks.repository.js";
import { toBookmarkResponse } from "./bookmark-response.js";
import { BookmarkThumbnailsService } from "./bookmark-thumbnails.service.js";
import { BookmarksService } from "./bookmarks.service.js";
import { MAX_IMAGE_BYTES } from "./link-preview.fetcher.js";
import { UploadErrorFilter } from "./upload-error.filter.js";
import {
  BookmarkConflictErrorResponse,
  BookmarkDetailResponse,
  BookmarkListResponse,
  BookmarkResponse,
} from "./dto/bookmark-response.dto.js";
import { EmptyTrashResponse } from "./dto/empty-trash.dto.js";
import { ListBookmarksQuery } from "./dto/list-bookmarks.dto.js";
import { SaveBookmarkDto } from "./dto/save-bookmark.dto.js";
import { UpdateBookmarkDto } from "./dto/update-bookmark.dto.js";
import {
  BulkCategoryDto,
  BulkCategoryResponse,
} from "./dto/bulk-category.dto.js";

@Controller("api/bookmarks")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class BookmarksController {
  constructor(
    private readonly bookmarks: BookmarksService,
    private readonly thumbnails: BookmarkThumbnailsService,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: BookmarkResponse, description: "새로 저장" })
  @ApiOkResponse({ type: BookmarkResponse, description: "이미 저장된 링크" })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiConflictResponse({ type: BookmarkConflictErrorResponse })
  @ApiUnprocessableEntityResponse({ type: ApiErrorResponse })
  // 신규/기존은 상태 코드로만 구분한다(FEAT-001)
  async save(
    @CurrentUser() user: AuthUser,
    @Body() dto: SaveBookmarkDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BookmarkResponse> {
    const { bookmark, created } = await this.bookmarks.save(user.id, dto);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return this.toResponse(bookmark);
  }

  // FEAT-002 AC-01~03. status=deleted면 휴지통. FEAT-008 AC-11 카테고리·미분류 필터
  @Get()
  @ApiOkResponse({ type: BookmarkListResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListBookmarksQuery,
  ): Promise<BookmarkListResponse> {
    const page = await this.bookmarks.list(
      user.id,
      query.status,
      query.limit,
      query.cursor,
      {
        categoryId: query.categoryId,
        uncategorized: query.uncategorized,
        favorite: query.favorite,
      },
    );
    return {
      items: page.items.map((b) => this.toResponse(b)),
      nextCursor: page.nextCursor,
    };
  }

  // FEAT-014 AC-08. 메모 본문 전체(수정 모달). 목록은 앞 300자만 준다
  @Get(":id")
  @ApiOkResponse({ type: BookmarkDetailResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async get(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ): Promise<BookmarkDetailResponse> {
    const bookmark = await this.bookmarks.get(user.id, id);
    return { ...this.toResponse(bookmark), body: bookmark.body };
  }

  @Post("bulk")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: BulkCategoryResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async bulkCategory(
    @CurrentUser() user: AuthUser,
    @Body() dto: BulkCategoryDto,
  ): Promise<BulkCategoryResponse> {
    return {
      updatedCount: await this.bookmarks.bulkCategory(
        user.id,
        dto.ids,
        dto.categoryId,
      ),
    };
  }

  // FEAT-011 AC-01~03. 제목 수정(비우면 사용자 제목 삭제). 휴지통·남의 링크는 404
  @Patch(":id")
  @ApiOkResponse({ type: BookmarkResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateBookmarkDto,
  ): Promise<BookmarkResponse> {
    return this.toResponse(await this.bookmarks.update(user.id, id, dto));
  }

  // FEAT-002 AC-14, ADR-022. ":id"보다 먼저 선언해야 "trash"가 링크 ID로 잡히지 않는다
  @Delete("trash")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: EmptyTrashResponse, description: "비어 있어도 200" })
  async emptyTrash(@CurrentUser() user: AuthUser): Promise<EmptyTrashResponse> {
    return { deletedCount: await this.bookmarks.emptyTrash(user.id) };
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: "이미 삭제됐어도 204" })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.bookmarks.remove(user.id, id);
  }

  @Post(":id/restore")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: BookmarkResponse, description: "이미 활성이어도 200" })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  @ApiConflictResponse({ type: BookmarkConflictErrorResponse })
  async restore(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ): Promise<BookmarkResponse> {
    return this.toResponse(await this.bookmarks.restore(user.id, id));
  }

  // FEAT-010 AC-06. multipart 필드 이름 file. 형식은 바이트로 확인한다
  @Put(":id/thumbnail")
  @UseFilters(UploadErrorFilter)
  @UseInterceptors(
    FileInterceptor("file", {
      // 상한을 1바이트 넘겨 받아 두고 서비스가 IMAGE_TOO_LARGE 문구로 거부한다. 그 이상은 필터가 같은 문구로
      limits: { fileSize: MAX_IMAGE_BYTES + 1, files: 1, fields: 0, parts: 2 },
    }),
  )
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @ApiOkResponse({ type: BookmarkResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  @ApiPayloadTooLargeResponse({ type: ApiErrorResponse })
  async uploadThumbnail(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @UploadedFile() file: { buffer: Buffer; size: number } | undefined,
  ): Promise<BookmarkResponse> {
    await this.thumbnails.upload(user.id, id, file);
    return this.toResponse(await this.bookmarks.get(user.id, id));
  }

  private toResponse(bookmark: BookmarkRecord): BookmarkResponse {
    return toBookmarkResponse(bookmark, this.thumbnails);
  }
}
