import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { THEME_KEY } from "@/shared/lib/theme";
import { ThemeToggle } from "./ThemeToggle";

// 버튼은 html[data-theme]을 MutationObserver로 지켜보고 다시 그린다. 관찰 콜백은 클릭이 끝난 뒤
// 마이크로태스크로 오므로, 클릭을 async act로 감싸 그 갱신까지 act 안에서 끝나게 한다.
// userEvent는 자체적으로 act 환경을 껐다 켜서 바깥 act와 겹치면 경고가 나므로 fireEvent를 쓴다
async function click(name: string) {
  const button = screen.getByRole("button", { name });
  await act(async () => {
    fireEvent.click(button);
  });
}

describe("화면 테마 버튼", () => {
  afterEach(() => {
    // 테마를 지우기 전에 버튼을 내린다. 그려진 채로 지우면 관찰 콜백이 테스트 밖에서 다시 그린다
    cleanup();
    delete document.documentElement.dataset.theme;
    window.localStorage.clear();
  });

  it("라이트에서 누르면 다크로 바뀌고 고른 값이 남는다", async () => {
    render(<ThemeToggle />);
    await click("다크 모드로 보기");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");
    expect(
      await screen.findByRole("button", { name: "라이트 모드로 보기" }),
    ).toBeInTheDocument();
  });

  it("다크로 골라 둔 상태면 누를 때 라이트로 돌아간다", async () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle />);
    await click("라이트 모드로 보기");
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
