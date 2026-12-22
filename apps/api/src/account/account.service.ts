import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { ThumbnailStorage } from "../bookmarks/thumbnail.storage.js";
import { ApiException } from "../common/api-error.js";
import { AccountRepository } from "./account.repository.js";

const FILE_DELETE_CONCURRENCY = 10;
const logger = new Logger("Account");

@Injectable()
export class AccountService {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly storage: ThumbnailStorage,
  ) {}

  async withdrawalSummary(userId: string) {
    const summary = await this.accounts.withdrawalSummary(userId);
    if (!summary) throw unauthenticated();
    return summary;
  }

  // FEAT-019 AC-08·10. DB는 전부 지우거나 전부 그대로다. 파일은 그 뒤에 지우고, 실패해도 탈퇴는 끝난 것이다
  async withdraw(userId: string): Promise<void> {
    const fileKeys = await this.accounts.deleteUser(userId);
    if (!fileKeys) throw unauthenticated();
    for (let i = 0; i < fileKeys.length; i += FILE_DELETE_CONCURRENCY) {
      await Promise.all(
        fileKeys
          .slice(i, i + FILE_DELETE_CONCURRENCY)
          .map((key) => this.removeFile(key)),
      );
    }
    logger.log({ event: "account_withdrawn", files: fileKeys.length });
  }

  private async removeFile(key: string): Promise<void> {
    try {
      await this.storage.remove(key);
    } catch (error) {
      // 운영자가 나중에 지울 수 있게 키를 남긴다(누구의 파일인지는 남기지 않는다)
      logger.error({
        event: "withdrawn_file_delete_failed",
        fileKey: key,
        code: (error as NodeJS.ErrnoException).code ?? "UNKNOWN",
      });
    }
  }
}

function unauthenticated() {
  return new ApiException(
    HttpStatus.UNAUTHORIZED,
    "UNAUTHENTICATED",
    "로그인이 필요해요.",
  );
}
