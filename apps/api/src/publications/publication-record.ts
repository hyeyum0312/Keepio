import type { Prisma } from "../generated/prisma/client.js";
import type {
  PublicationLayout,
  PublicationResponse,
} from "./dto/publication.dto.js";

export const PUBLICATION_SELECT = {
  slug: true,
  isActive: true,
  showNotes: true,
  layout: true,
  publishedAt: true,
} as const satisfies Prisma.PublicationSelect;

export type PublicationRecord = Prisma.PublicationGetPayload<{
  select: typeof PUBLICATION_SELECT;
}>;

export function toPublicationResponse(
  publication: PublicationRecord,
): PublicationResponse {
  return {
    slug: publication.slug,
    active: publication.isActive,
    showNotes: publication.showNotes,
    layout: toLayout(publication.layout),
    publishedAt: publication.publishedAt.toISOString(),
  };
}

// DB CHECK가 두 값만 허용한다. 타입만 좁힌다
export function toLayout(value: string): PublicationLayout {
  return value === "list" ? "list" : "card";
}

// 켜기·끄기에서 함께 저장하는 값(FEAT-018 AC-04, FEAT-020 AC-06)
export interface PublicationInput {
  active: boolean;
  showNotes: boolean;
  layout: PublicationLayout;
}
