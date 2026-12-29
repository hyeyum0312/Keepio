const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

// AC-10. 한국 시간 날짜(YYYY-MM-DD). 한국은 서머타임이 없어 9시간을 더하면 된다
export function kstDay(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}
