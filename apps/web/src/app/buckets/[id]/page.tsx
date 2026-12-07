import { AppShell } from "@/features/app-shell";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { BucketDetail } from "@/features/buckets";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";

// BKT-02 버킷 상세(FEAT-016). 선택 막대가 아래에 붙으므로 아래 여백을 넉넉히 둔다
export default async function BucketPage(props: PageProps<"/buckets/[id]">) {
  const { id } = await props.params;
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-6 pb-24 md:px-10 md:pt-8">
          {/* 다른 버킷으로 옮기면 화면 상태(선택·정렬·끌기)를 새로 시작한다 */}
          <BucketDetail key={id} id={id} />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
