import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { BookmarksModule } from "../bookmarks/bookmarks.module.js";
import { AccountController } from "./account.controller.js";
import { AccountRepository } from "./account.repository.js";
import { AccountService } from "./account.service.js";

// FEAT-019. 링크 파일까지 지우므로 auth가 아니라 따로 둔다(bookmarks가 auth를 쓴다)
@Module({
  imports: [AuthModule, BookmarksModule],
  controllers: [AccountController],
  providers: [AccountService, AccountRepository],
})
export class AccountModule {}
