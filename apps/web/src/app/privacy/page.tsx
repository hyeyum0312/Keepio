import type { Metadata } from "next";
import { LegalPage, PRIVACY } from "@/features/legal";

export const metadata: Metadata = { title: "개인정보처리방침 | Keepio" };

// INFO-02 개인정보처리방침(FEAT-019). 로그인 없이 연다
export default function PrivacyPage() {
  return <LegalPage document={PRIVACY} />;
}
