import type { Prisma } from "../generated/prisma/client.js";
import type { PublicationResponse } from "./dto/publication.dto.js";

export const PUBLICATION_SELECT = {
  slug: true,
  isActive: true,
  showNotes: true,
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
    publishedAt: publication.publishedAt.toISOString(),
  };
}
