// ⋯ 메뉴 "공유"(LINK-01 2026-12-01). 손가락으로 쓰는 기기(모바일)는 OS 공유 시트, 그 밖(PC)은 주소 복사.
// 공유 시트를 사용자가 닫으면 cancelled(알림 없음). 복사를 못 하면 failed
export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

export async function shareLink(
  url: string,
  title: string,
): Promise<ShareResult> {
  const coarse = !!window.matchMedia?.("(pointer: coarse)").matches;
  if (coarse && typeof navigator.share === "function") {
    try {
      await navigator.share({ url, title });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      // 공유 시트를 못 열면 복사로 넘어간다
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
