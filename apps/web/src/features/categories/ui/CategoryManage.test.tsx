import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { CategoryManage } from "./CategoryManage";

const CATEGORIES = [
  { id: "c1", name: "디자인", bookmarkCount: 31, pinned: false },
  { id: "c2", name: "모션", bookmarkCount: 4, pinned: false },
];

function setup(
  overrides: Partial<React.ComponentProps<typeof CategoryManage>> = {},
) {
  const props = {
    categories: CATEGORIES,
    onClose: vi.fn(),
    onDelete: vi.fn(async () => null),
    onRename: vi.fn(async () => ({ ok: true as const })),
    onMerge: vi.fn(async () => null),
    ...overrides,
  };
  render(<CategoryManage {...props} />);
  return props;
}

describe("카테고리 관리 — 이름 바꾸기 (CAT-01, FEAT-008 AC-17)", () => {
  it("이름을 누르면 그 자리에서 입력칸이 되고 Enter면 저장한다", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    const input = screen.getByRole("textbox", { name: "디자인 새 이름" });
    await user.clear(input);
    await user.type(input, "UI 디자인{Enter}");
    expect(props.onRename).toHaveBeenCalledWith("c1", "UI 디자인");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("포커스가 나가면 저장한다", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "디자인 새 이름" }),
      "!",
    );
    await user.click(screen.getByRole("heading", { name: "카테고리 관리" }));
    expect(props.onRename).toHaveBeenCalledTimes(1);
    expect(props.onRename).toHaveBeenCalledWith("c1", "디자인!");
  });

  it("Esc면 저장하지 않고 닫으며 모달은 그대로 둔다", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "디자인 새 이름" }),
      "!{Escape}",
    );
    expect(props.onRename).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("그대로거나 비우면 부르지 않는다", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "모션 이름 바꾸기" }));
    await user.clear(screen.getByRole("textbox", { name: "모션 새 이름" }));
    await user.keyboard("{Enter}");
    expect(props.onRename).not.toHaveBeenCalled();
  });

  it("같은 이름이 있으면(409) 합치기를 권하고 [합치기]면 merge를 부른다", async () => {
    const user = userEvent.setup();
    const props = setup({
      onRename: vi.fn(async () => ({
        ok: false as const,
        message: "이미 있는 카테고리 이름이에요.",
        conflictId: "c2",
      })),
    });
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    const input = screen.getByRole("textbox", { name: "디자인 새 이름" });
    await user.clear(input);
    await user.type(input, "모션{Enter}");
    expect(screen.getByText("모션으로 합칠까요?")).toBeInTheDocument();
    expect(
      screen.getByText(
        "‘디자인’의 링크 31개가 ‘모션’으로 옮겨지고 ‘디자인’은 사라져요. 태그는 그대로예요.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "합치기" }));
    expect(props.onMerge).toHaveBeenCalledWith("c1", "c2");
  });

  it("합치기를 취소하면 입력하던 이름 그대로 편집으로 돌아간다", async () => {
    const user = userEvent.setup();
    const props = setup({
      onRename: vi.fn(async () => ({
        ok: false as const,
        message: "이미 있는 카테고리 이름이에요.",
        conflictId: "c2",
      })),
    });
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    const input = screen.getByRole("textbox", { name: "디자인 새 이름" });
    await user.clear(input);
    await user.type(input, "모션{Enter}");
    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(props.onMerge).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "디자인 새 이름" })).toHaveValue(
      "모션",
    );
  });

  it("409가 아닌 실패는 서버 문구를 그 줄에 보여 준다", async () => {
    const user = userEvent.setup();
    setup({
      onRename: vi.fn(async () => ({
        ok: false as const,
        message: "카테고리 이름은 1~20자로 입력해 주세요.",
      })),
    });
    await user.click(
      screen.getByRole("button", { name: "디자인 이름 바꾸기" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "디자인 새 이름" }),
      "!{Enter}",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "카테고리 이름은 1~20자로 입력해 주세요.",
    );
  });
});
