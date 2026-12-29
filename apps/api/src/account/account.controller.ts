import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import type { Response } from "express";
import { CurrentUser } from "../auth/current-user.decorator.js";
import { clearRefreshCookie } from "../auth/refresh-cookie.js";
import { type AuthUser, UserGuard } from "../auth/user.guard.js";
import { ApiErrorResponse } from "../common/api-error.js";
import { AccountService } from "./account.service.js";
import { WithdrawalSummaryResponse } from "./dto/withdrawal.dto.js";

// FEAT-019 회원 탈퇴(ADR-026). Authorization 헤더로만 받아 쿠키만으로는 실행되지 않는다
@Controller("api/me")
@UseGuards(UserGuard)
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
export class AccountController {
  constructor(private readonly accounts: AccountService) {}

  @Get("withdrawal")
  @ApiOkResponse({ type: WithdrawalSummaryResponse })
  withdrawalSummary(
    @CurrentUser() user: AuthUser,
  ): Promise<WithdrawalSummaryResponse> {
    return this.accounts.withdrawalSummary(user.id);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description: "계정과 저장한 내용을 모두 지웠다. 되돌릴 수 없다",
  })
  async withdraw(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.accounts.withdraw(user.id);
    clearRefreshCookie(res);
  }
}
