import { renderHook } from "@testing-library/react";
import { useScrollLock } from "./useScrollLock";

describe("useScrollLock", () => {
  it("열려 있는 동안 html 스크롤을 막고, 겹쳐 열리면 마지막 것이 닫힐 때 푼다", () => {
    const outer = renderHook(() => useScrollLock());
    expect(document.documentElement.style.overflow).toBe("hidden");
    const inner = renderHook(() => useScrollLock());
    inner.unmount();
    expect(document.documentElement.style.overflow).toBe("hidden");
    outer.unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("active가 false면 막지 않는다", () => {
    const { rerender, unmount } = renderHook(({ on }) => useScrollLock(on), {
      initialProps: { on: false },
    });
    expect(document.documentElement.style.overflow).toBe("");
    rerender({ on: true });
    expect(document.documentElement.style.overflow).toBe("hidden");
    unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });
});
