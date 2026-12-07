import { AppShell } from "@/features/app-shell";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { BookmarkList, EmptyTrashButton } from "@/features/bookmarks";

// 휴지통(FEAT-002, FEAT-009에서 계정 메뉴로 분리)
export default function TrashPage() {
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 pt-4 pb-16 md:px-10 md:pt-8">
          {/* FEAT-002 AC-15(2026-12-07): 제목 오른쪽 [휴지통 비우기] */}
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-lg font-semibold tracking-[-0.01em]">휴지통</h1>
            <EmptyTrashButton />
          </div>
          <BookmarkList status="deleted" />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
