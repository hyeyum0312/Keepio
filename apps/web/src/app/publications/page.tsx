import { AppShell } from "@/features/app-shell";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { SharedPagesHome } from "@/features/publications";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";

// PUB-01 공유한 페이지(FEAT-018)
export default function PublicationsPage() {
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-6 pb-16 md:px-10 md:pt-8">
          <SharedPagesHome />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
