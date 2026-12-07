import { AppShell } from "@/features/app-shell";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { LinksWithBuckets } from "@/features/buckets";

// 내 링크(FEAT-009 후속, LINK-01 2026-11-19 시안): 화면 제목·[+ 링크 저장](AllLinks) + 정리한 링크(목록형/카드형).
// 검색·알림·계정은 앱 틀 위쪽 막대에 있다
export default function LinksPage() {
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-6 pb-16 md:gap-8 md:px-10 md:pt-8">
          <LinksWithBuckets />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
