// 한 줄 입력칸(2026-12-04 ADR-021). 모양을 한 곳에서 정한다. Radix에는 입력칸 부품이 없어 직접 만든다.
// save: 저장 폼 칸. 모바일 56px·둥근 16px·17px, PC 40px 알약·14px. 회색 채운 칸, 포커스면 초록 테두리
// search: 위쪽 막대 검색. 40px 알약, 흰 면 + 연한 선
// muted: 고르기 목록 안 검색. 40px 알약, 연한 회색 면
const VARIANTS = {
  save: "block h-14 w-full rounded-2xl border-2 bg-save-field px-4 text-[17px] font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground focus:border-save-line focus:bg-surface md:h-10 md:rounded-full md:border md:text-sm md:font-normal",
  search:
    "h-10 w-full rounded-full border border-border-subtle bg-surface px-4 text-sm placeholder:text-muted-foreground disabled:cursor-default",
  muted:
    "h-10 w-full rounded-full bg-muted px-3 text-sm placeholder:text-muted-foreground focus-visible:focus-ring",
} as const;

export function Input({
  variant,
  invalid = false,
  className = "",
  ...props
}: React.ComponentProps<"input"> & {
  variant: keyof typeof VARIANTS;
  // 서버가 거부한 값: 오류 테두리(save만)
  invalid?: boolean;
}) {
  const border =
    variant === "save"
      ? invalid
        ? "border-destructive"
        : "border-transparent"
      : "";
  return (
    <input
      aria-invalid={invalid || undefined}
      className={`${VARIANTS[variant]} ${border} ${className}`.trim()}
      {...props}
    />
  );
}
