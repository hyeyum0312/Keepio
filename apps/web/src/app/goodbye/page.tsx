import type { Metadata } from "next";
import { GoodbyeScreen } from "@/features/settings";

export const metadata: Metadata = {
  title: "Keepio",
  robots: { index: false, follow: false },
};

// 탈퇴한 뒤(FEAT-019 AC-09)
export default function GoodbyePage() {
  return <GoodbyeScreen />;
}
