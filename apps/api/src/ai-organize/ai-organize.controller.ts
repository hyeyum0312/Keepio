import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import type { Response } from "express";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { type AuthUser, UserGuard } from "../auth/user.guard.js";
import { toBookmarkResponse } from "../bookmarks/bookmark-response.js";
import { BookmarkThumbnailsService } from "../bookmarks/bookmark-thumbnails.service.js";
import { ApiErrorResponse } from "../common/api-error.js";
import { AiOrganizeService } from "./ai-organize.service.js";
import {
  AiOrganizeStatusResponse,
  AiOrganizeSuggestionsResponse,
  AppliedChoicesResponse,
  CategoryChoicesDto,
  UndoneChoicesResponse,
} from "./dto/ai-organize.dto.js";

// FEAT-021. 미분류 링크의 카테고리를 제안받고(바꾸지 않음), 고른 것만 적용하고, 한 번에 되돌린다
@Controller("api/ai-organize")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class AiOrganizeController {
  constructor(
    private readonly organize: AiOrganizeService,
    private readonly thumbnails: BookmarkThumbnailsService,
  ) {}

  @Get()
  @ApiOkResponse({ type: AiOrganizeStatusResponse })
  status(@CurrentUser() user: AuthUser): Promise<AiOrganizeStatusResponse> {
    return this.organize.status(user.id);
  }

  @Post("suggestions")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AiOrganizeSuggestionsResponse })
  @ApiTooManyRequestsResponse({ type: ApiErrorResponse })
  @ApiServiceUnavailableResponse({ type: ApiErrorResponse })
  async suggest(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AiOrganizeSuggestionsResponse> {
    // 화면을 닫으면 AI 호출도 그만둔다. 응답을 다 보낸 뒤의 close에는 취소할 것이 없다
    const closed = new AbortController();
    res.once("close", () => closed.abort());
    const result = await this.organize.suggest(user.id, closed.signal);
    return {
      ...result,
      items: result.items.map((item) => ({
        ...item,
        bookmark: toBookmarkResponse(item.bookmark, this.thumbnails),
      })),
    };
  }

  @Post("apply")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AppliedChoicesResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async apply(
    @CurrentUser() user: AuthUser,
    @Body() dto: CategoryChoicesDto,
  ): Promise<AppliedChoicesResponse> {
    return { applied: await this.organize.apply(user.id, dto.items) };
  }

  @Post("undo")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: UndoneChoicesResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  async undo(
    @CurrentUser() user: AuthUser,
    @Body() dto: CategoryChoicesDto,
  ): Promise<UndoneChoicesResponse> {
    return { undoneCount: await this.organize.undo(user.id, dto.items) };
  }
}
