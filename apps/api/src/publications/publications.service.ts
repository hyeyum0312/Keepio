import { HttpStatus, Injectable } from "@nestjs/common";
import { isUuid } from "../bookmarks/lib/cursor.js";
import { ApiException } from "../common/api-error.js";
import { isSlug } from "./lib/slug.js";
import type { PublicationRecord } from "./publication-record.js";
import {
  type PublicationListRecord,
  type PublicPageRecord,
  PublicationsRepository,
} from "./publications.repository.js";

const BUCKET_NOT_FOUND_MESSAGE = "버킷을 찾을 수 없어요.";
const PAGE_NOT_FOUND_MESSAGE = "지금은 볼 수 없는 페이지예요";

function notFound(message: string): ApiException {
  return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", message);
}

@Injectable()
export class PublicationsService {
  constructor(private readonly publications: PublicationsRepository) {}

  async set(
    userId: string,
    bucketId: string,
    input: { active: boolean; showNotes: boolean },
  ): Promise<PublicationRecord> {
    if (!isUuid(bucketId)) throw notFound(BUCKET_NOT_FOUND_MESSAGE);
    const saved = await this.publications.set(userId, bucketId, input);
    if (!saved) throw notFound(BUCKET_NOT_FOUND_MESSAGE);
    return saved;
  }

  list(userId: string): Promise<PublicationListRecord[]> {
    return this.publications.listActive(userId);
  }

  // AC-12. 없는 주소·꺼진 페이지·삭제된 버킷을 구분해 주지 않는다
  async getPublic(slug: string): Promise<PublicPageRecord> {
    const page = isSlug(slug) ? await this.publications.findPublic(slug) : null;
    if (!page) throw notFound(PAGE_NOT_FOUND_MESSAGE);
    return page;
  }
}
