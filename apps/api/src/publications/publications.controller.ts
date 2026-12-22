import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Put,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { type AuthUser, UserGuard } from "../auth/user.guard.js";
import { BookmarkThumbnailsService } from "../bookmarks/bookmark-thumbnails.service.js";
import { ApiErrorResponse } from "../common/api-error.js";
import {
  PublicationListResponse,
  PublicationResponse,
  PublicPageResponse,
  SetPublicationDto,
} from "./dto/publication.dto.js";
import { autoCoverArt } from "./lib/auto-cover.js";
import { toPublicLink } from "./lib/public-link.js";
import { toLayout, toPublicationResponse } from "./publication-record.js";
import { PublicationsService } from "./publications.service.js";

// FEAT-018 AC-01~04. 버킷 공유 켜기·끄기·메모 공개
@Controller("api/buckets/:id/publication")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class BucketPublicationController {
  constructor(private readonly publications: PublicationsService) {}

  @Put()
  @ApiOkResponse({ type: PublicationResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async set(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: SetPublicationDto,
  ): Promise<PublicationResponse> {
    return toPublicationResponse(
      await this.publications.set(user.id, id, {
        active: dto.active,
        showNotes: dto.showNotes,
        layout: dto.layout,
      }),
    );
  }
}

// AC-16. 공유 중인 페이지 목록
@Controller("api/publications")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class PublicationsController {
  constructor(private readonly publications: PublicationsService) {}

  @Get()
  @ApiOkResponse({ type: PublicationListResponse })
  async list(@CurrentUser() user: AuthUser): Promise<PublicationListResponse> {
    const rows = await this.publications.list(user.id);
    return {
      items: rows.map((row) => ({
        id: row.bucket.id,
        title: row.bucket.title,
        description: row.bucket.description,
        coverArt: row.bucket.coverArt,
        itemCount: row.bucket._count.items,
        publication: toPublicationResponse(row),
      })),
    };
  }
}

// AC-08~12. 로그인 없이 본다. 이 컨트롤러에는 UserGuard를 붙이지 않는다
@Controller("api/public/pages")
export class PublicPagesController {
  constructor(
    private readonly publications: PublicationsService,
    private readonly thumbnails: BookmarkThumbnailsService,
  ) {}

  @Get(":slug")
  // 끄면 바로 닫혀야 하므로 중간 캐시에 남기지 않는다
  @Header("Cache-Control", "no-store")
  @ApiOkResponse({ type: PublicPageResponse })
  @ApiNotFoundResponse({ type: ApiErrorResponse })
  async get(@Param("slug") slug: string): Promise<PublicPageResponse> {
    const { bucket, showNotes, layout } =
      await this.publications.getPublic(slug);
    return {
      title: bucket.title,
      description: bucket.description,
      coverArt: bucket.coverArt ?? autoCoverArt(bucket.id),
      layout: toLayout(layout),
      itemCount: bucket.items.length,
      updatedAt: bucket.updatedAt.toISOString(),
      items: bucket.items.map((item) =>
        toPublicLink(item, showNotes, this.thumbnails),
      ),
    };
  }
}
