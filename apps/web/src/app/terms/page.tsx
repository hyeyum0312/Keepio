import type { Metadata } from "next";
import { LegalPage, TERMS } from "@/features/legal";

export const metadata: Metadata = { title: "이용약관 | Keepio" };

// INFO-01 이용약관(FEAT-019). 로그인 없이 연다
export default function TermsPage() {
  return <LegalPage document={TERMS} />;
}
