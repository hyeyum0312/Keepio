import { AppShell } from "@/features/app-shell";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { SettingsHome } from "@/features/settings";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";

// SET-01 설정(FEAT-019)
export default function SettingsPage() {
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        <main className="mx-auto w-full max-w-2xl px-6 pt-6 pb-16 md:px-10 md:pt-8">
          <SettingsHome />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
