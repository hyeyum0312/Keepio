import {
  getPublicPagesControllerGetUrl,
  type PublicPageResponse,
} from "@keepio/api-client";
import { cache } from "react";

// 테스트 배포의 api(Render Free)는 쉬면 잠들어 첫 응답이 30초쯤 걸린다(SETUP 10장)
const TIMEOUT_MS = 45_000;

// web 서버가 api를 직접 부른다. 배포에서는 브라우저용 주소가 web 자신이라 프록시 대상을 먼저 쓴다(next.config.ts)
function apiBaseUrl(): string {
  const base =
    process.env.API_PROXY_TARGET ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:7711";
  return base.replace(/\/+$/, "");
}

// FEAT-018 AC-08·12·13. 없거나 꺼진 페이지는 null, 그 밖의 실패는 throw(404로 바꾸지 않는다).
// 저장해 두지 않는다(no-store): 끄면 바로 닫혀야 한다. cache()는 한 요청 안에서 메타데이터와 화면이 같이 쓰게 할 뿐이다
export const getPublicPage = cache(
  async (slug: string): Promise<PublicPageResponse | null> => {
    const res = await fetch(
      `${apiBaseUrl()}${getPublicPagesControllerGetUrl(encodeURIComponent(slug))}`,
      { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`public page request failed: ${res.status}`);
    return (await res.json()) as PublicPageResponse;
  },
);
