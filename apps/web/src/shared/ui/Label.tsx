"use client";

import * as LabelPrimitive from "@radix-ui/react-label";

// 입력칸 이름(Radix Label, 2026-12-04 ADR-021). 기본은 작은 보조 글자, 바꿀 때만 className으로 덮는다
export function Label({
  className = "text-sm font-medium text-muted-foreground",
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={className} {...props} />;
}
