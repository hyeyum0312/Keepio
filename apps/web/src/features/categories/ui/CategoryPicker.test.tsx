import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CategoryPicker } from "./CategoryPicker";

const CATEGORIES = [
  { id: "c1", name: "디자인", bookmarkCount: 2, pinned: false },
  { id: "c2", name: "여행", bookmarkCount: 1, pinned: false },
];

// 고르기 버튼이 화면의 어디에 있는지 흉내 낸다(jsdom은 배치를 계산하지 않는다)
function placeTrigger(top: number) {
  const button = screen.getByRole("button", { name: /카테고리 선택/ });
  button.getBoundingClientRect = () =>
    ({
      top,
      bottom: top + 40,
      left: 0,
      right: 200,
      width: 200,
      height: 40,
      x: 0,
      y: top,
    }) as DOMRect;
  return button;
}

describe("카테고리 고르기 여는 방향 (2026-12-04)", () => {
  it("아래 공간이 충분하면 아래로, 아래가 좁고 위가 더 넓으면 위로 연다", async () => {
    const { unmount } = render(
      <CategoryPicker
        value={null}
        categories={CATEGORIES}
        onSelect={vi.fn()}
      />,
    );
    await userEvent.click(placeTrigger(100));
    expect(
      screen.getByRole("dialog", { name: "카테고리 고르기" }),
    ).toHaveAttribute("data-open-side", "bottom");
    unmount();

    render(
      <CategoryPicker
        value={null}
        categories={CATEGORIES}
        onSelect={vi.fn()}
      />,
    );
    // jsdom 창 높이 768px: 버튼 아래가 약 100px만 남는다
    await userEvent.click(placeTrigger(window.innerHeight - 140));
    expect(
      screen.getByRole("dialog", { name: "카테고리 고르기" }),
    ).toHaveAttribute("data-open-side", "top");
  });
});
