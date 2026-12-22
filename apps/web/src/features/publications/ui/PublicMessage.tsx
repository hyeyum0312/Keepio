import { KeepioWordmark } from "@/shared/ui/KeepioWordmark";

// PUBLIC-01의 볼 수 없는 페이지(404)와 서버 오류 화면. 공유 페이지와 같이 늘 라이트 모드
export function PublicMessage({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action: React.ReactNode;
}) {
  return (
    <main
      data-theme="light"
      className="flex min-h-dvh flex-col items-center justify-center gap-2.5 bg-surface px-6 text-center text-foreground"
    >
      <span className="mb-4">
        <KeepioWordmark size={24} />
      </span>
      <h1 className="text-[22px] font-bold tracking-[-0.02em] break-keep">
        {title}
      </h1>
      {description && (
        <p className="text-[15px] break-keep text-muted-foreground">
          {description}
        </p>
      )}
      <div className="mt-3">{action}</div>
    </main>
  );
}
