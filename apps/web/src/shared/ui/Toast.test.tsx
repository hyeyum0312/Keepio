import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider, useToast } from "./Toast";

function Trigger({
  message,
  tone,
}: {
  message: string;
  tone?: "success" | "error";
}) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast(message, tone)}>
      보내기
    </button>
  );
}

describe("토스트 (2026-12-04)", () => {
  it("Provider 안에서는 문구를 보여 준다", async () => {
    render(
      <ToastProvider>
        <Trigger message="링크를 저장했어요." />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(await screen.findAllByText("링크를 저장했어요.")).not.toHaveLength(
      0,
    );
  });

  it("Provider 밖에서는 아무 일도 하지 않는다", async () => {
    render(<Trigger message="안 보임" tone="error" />);
    await userEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(screen.queryByText("안 보임")).not.toBeInTheDocument();
  });
});
