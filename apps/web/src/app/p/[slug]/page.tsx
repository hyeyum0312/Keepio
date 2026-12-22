import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PublicPage } from "@/features/publications";
import { coverByNumber } from "@/shared/lib/bucket-art";
import { getPublicPage } from "./get-public-page";

const NOINDEX: Metadata["robots"] = { index: false, follow: false };

// FEAT-018 AC-14. 메신저 미리보기는 되고 검색에는 나오지 않는다(D-06)
export async function generateMetadata(
  props: PageProps<"/p/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const page = await getPublicPage(slug);
  if (!page) return { title: "Keepio", robots: NOINDEX };
  const description = page.description ?? `링크 ${page.itemCount}개`;
  return {
    metadataBase: await requestOrigin(),
    title: page.title,
    description,
    robots: NOINDEX,
    openGraph: {
      title: page.title,
      description,
      siteName: "keepio",
      type: "website",
      images: [coverByNumber(page.coverArt)],
    },
  };
}

// 미리보기 이미지는 절대 주소여야 한다. 배포 환경마다 주소가 달라 요청에서 읽는다
async function requestOrigin(): Promise<URL | null> {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const proto = list.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  return host ? URL.parse(`${proto}://${host}`) : null;
}

// PUBLIC-01. 로그인 없이 연다(RequireAuth를 붙이지 않는다)
export default async function SharedPage(props: PageProps<"/p/[slug]">) {
  const { slug } = await props.params;
  const page = await getPublicPage(slug);
  if (!page) notFound();
  return <PublicPage page={page} />;
}
