import Image from "next/image";
import Link from "next/link";
import { type BucketArt, bucketArtFor } from "@/shared/lib/bucket-art";
import { HomeIcon } from "./HomeIcons";

export type BucketTile = {
  id: string;
  name: string;
  // 한 줄 설명(선택). 버킷 명세(BKT-02)에서 `description`으로 정한다. 없으면 줄을 그리지 않는다
  description?: string;
  // 사용자가 고른 썸네일. 없으면 중성 톤 8장 중 버킷 ID로 정한 그림
  art?: BucketArt;
  // FEAT-016 AC-25. 실제 버킷이면 버킷 상세로 간다(예시 카드는 없음)
  href?: string;
};

// 홈 버킷 카드(07-BRAND §7 "버킷 카드", 2026-11-21): 카드 틀 없이 썸네일 하나.
// 왼쪽 위 책갈피, 이름은 썸네일 안 왼쪽 아래 흰 글자(아래쪽만 완만한 검정 그라데이션), 설명 한 줄은 썸네일 아래.
// 썸네일 색은 앞으로 늘고 사용자 사진도 들어오므로 어떤 이미지에서도 읽히게 한다. 링크 개수·칩·색 번짐은 넣지 않는다
export function BucketTiles({
  buckets,
  trailing,
}: {
  buckets: BucketTile[];
  // 마지막 칸(FEAT-016 AC-25 "+ 새 버킷" 타일)
  trailing?: React.ReactNode;
}) {
  return (
    <ul
      className={`flex snap-x gap-3 overflow-x-auto md:grid md:gap-4 md:overflow-visible ${
        trailing && buckets.length > 0 ? "md:grid-cols-4" : "md:grid-cols-3"
      }`}
    >
      {buckets.map((bucket) => (
        <li
          key={bucket.id}
          className="group w-[220px] shrink-0 snap-start md:w-auto"
        >
          <TileLink href={bucket.href} name={bucket.name}>
            {/* 마우스를 올리면 썸네일이 2px 떠오른다(시안 홈 1-B .bkA:hover, 0.15초). 동작 줄이기 설정이면 움직이지 않는다 */}
            <span className="relative block aspect-[16/10] overflow-hidden rounded-2xl bg-muted transition-transform duration-150 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
              <Image
                src={bucketArtFor(bucket)}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 220px"
                className="object-cover"
              />
              <span
                aria-hidden="true"
                className="kp-bucket-scrim absolute inset-x-0 bottom-0 h-[62%]"
              />
              <span className="absolute top-3 left-3 text-white drop-shadow-sm">
                <HomeIcon name="bookmark" size={18} filled />
              </span>
              <span className="kp-on-image absolute right-3.5 bottom-3 left-3.5 truncate text-sm font-bold">
                {bucket.name}
              </span>
            </span>
            {bucket.description && (
              <p className="mt-2 truncate px-0.5 text-[13px] text-muted-foreground">
                {bucket.description}
              </p>
            )}
          </TileLink>
        </li>
      ))}
      {trailing && (
        <li className="w-[220px] shrink-0 snap-start md:w-auto">{trailing}</li>
      )}
    </ul>
  );
}

function TileLink({
  href,
  name,
  children,
}: {
  href?: string;
  name: string;
  children: React.ReactNode;
}) {
  if (!href) return <>{children}</>;
  return (
    <Link
      href={href}
      aria-label={`버킷: ${name}`}
      className="block rounded-2xl focus-visible:focus-ring"
    >
      {children}
    </Link>
  );
}
