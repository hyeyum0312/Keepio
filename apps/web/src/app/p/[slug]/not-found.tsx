import Link from "next/link";
import { PublicMessage } from "@/features/publications";

// FEAT-018 AC-12. 꺼진 페이지·없는 주소·삭제된 버킷이 모두 같은 화면
export default function SharedPageNotFound() {
  return (
    <PublicMessage
      title="지금은 볼 수 없는 페이지예요"
      description="공유가 꺼졌거나 주소가 잘못됐어요."
      action={
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-semibold focus-visible:focus-ring"
        >
          keepio 알아보기
        </Link>
      }
    />
  );
}
