import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// next/font는 Next 빌드에서만 동작한다. 테스트에서는 클래스 이름만 돌려준다(로고 워드마크 등)
vi.mock("next/font/google", () => ({
  Young_Serif: () => ({ className: "font-young-serif" }),
}));
vi.mock("next/font/local", () => ({
  default: () => ({ className: "font-suit", variable: "font-suit" }),
}));

// jsdom에는 ResizeObserver가 없다. Radix Popover(위치 계산)가 쓰므로 아무것도 하지 않는 대역을 둔다(ADR-021)
if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(() => {
  cleanup();
});
