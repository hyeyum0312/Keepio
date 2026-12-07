import { AppShell } from "@/features/app-shell";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { BucketsHome } from "@/features/buckets";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";

// BKT-01 버킷 목록(FEAT-016)
export default function BucketsPage() {
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-6 pb-16 md:px-10 md:pt-8">
          <BucketsHome />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
