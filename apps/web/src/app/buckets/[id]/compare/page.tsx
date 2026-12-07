import { AppShell } from "@/features/app-shell";
import { AccountMenu, RequireAuth } from "@/features/auth";
import { BucketCompare } from "@/features/buckets";
import { DEV_MENU_LINKS, isPreviewEnabled } from "@/shared/lib/preview";

// BKT-03 버킷 안 비교(FEAT-016 AC-19~23). 비교할 링크는 주소 ?ids=a,b,c(최대 4개, 버킷에 없는 것은 무시)
export default async function BucketComparePage(
  props: PageProps<"/buckets/[id]/compare">,
) {
  const { id } = await props.params;
  const { ids } = await props.searchParams;
  const list = (Array.isArray(ids) ? ids.join(",") : (ids ?? ""))
    .split(",")
    .filter(Boolean);
  return (
    <RequireAuth>
      <AppShell
        account={
          <AccountMenu devLinks={isPreviewEnabled() ? DEV_MENU_LINKS : []} />
        }
      >
        {/* 열이 4개라 다른 화면보다 넓게 쓴다(최대 1400px) */}
        <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-6 pb-16 md:px-10">
          <BucketCompare key={id} id={id} initialIds={list} />
        </main>
      </AppShell>
    </RequireAuth>
  );
}
