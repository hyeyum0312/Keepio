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
import { ApiErrorResponse } from "../common/api-error.js";
import { CategoriesService } from "./categories.service.js";
import type { CategoryRecord } from "./categories.repository.js";
import {
  CategoryConflictErrorResponse,
  CategoryListResponse,
  CategoryResponse,
} from "./dto/category-response.dto.js";
import { CreateCategoryDto } from "./dto/create-category.dto.js";
import { MergeCategoryDto } from "./dto/merge-category.dto.js";
import { UpdateCategoryDto } from "./dto/update-category.dto.js";

@Controller("api/categories")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOkResponse({ type: CategoryListResponse })
  async list(@CurrentUser() user: AuthUser): Promise<CategoryListResponse> {
    const { items, totalCount, uncategorizedCount, favoriteCount } =
      await this.categories.list(user.id);
    return {
      items: items.map(toResponse),
      totalCount,
      uncategorizedCount,
      favoriteCount,
    };
  }

  @Post()
  @ApiCreatedResponse({ type: CategoryResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiConflictResponse({
    type: CategoryConflictErrorResponse,
    description: "같은 이름이 이미 있다. 기존 카테고리 ID를 함께 준다",
  })
  @ApiUnprocessableEntityResponse({ type: ApiErrorResponse })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateCategoryDto,
  ): Promise<CategoryResponse> {
    return toResponse(await this.categories.create(user.id, dto.name));
  }

  // AC-15 고정·해제, AC-17 이름 바꾸기(2026-12-04). 보낸 항목만 고친다(이름 → 고정 순서)
  @Patch(":id")
  @ApiOkResponse({ type: CategoryResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  @ApiConflictResponse({
    type: CategoryConflictErrorResponse,
    description: "다른 카테고리와 같은 이름이다. 그 카테고리 ID를 함께 준다",
  })
  @ApiUnprocessableEntityResponse({ type: ApiErrorResponse })
  async update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<CategoryResponse> {
    let record =
      dto.name === undefined
        ? await this.categories.requireOwned(user.id, id)
        : await this.categories.rename(user.id, id, dto.name);
    if (dto.pinned !== undefined) {
      record = await this.categories.setPinned(user.id, id, dto.pinned);
    }
    return toResponse(record);
  }

  // AC-05 합치기(2026-12-04). 이 카테고리의 링크를 모두 대상으로 옮기고 이 카테고리는 지운다. 대상 카테고리를 돌려준다
  @Post(":id/merge")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: CategoryResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async merge(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: MergeCategoryDto,
  ): Promise<CategoryResponse> {
    return toResponse(await this.categories.merge(user.id, id, dto.targetId));
  }

  // AC-04. 링크는 지우지 않고 미분류로 둔다
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: "링크는 남고 미분류가 된다" })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.categories.remove(user.id, id);
  }
}

function toResponse(record: CategoryRecord): CategoryResponse {
  return {
    id: record.id,
    name: record.name,
    bookmarkCount: record.bookmarkCount,
    pinned: !!record.pinnedAt,
  };
}
