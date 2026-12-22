import { render, screen, within } from "@testing-library/react";
import { AppShell } from "./AppShell";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("앱 틀 (FEAT-009)", () => {
  it("현재 화면 메뉴를 표시하고, 기능이 없는 메뉴는 시안처럼 보이되 누를 수 없고 '준비 중'으로 읽힌다", () => {
    render(<AppShell>본문</AppShell>);
    const nav = screen.getByRole("navigation", { name: "주요 메뉴" });
    expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent("홈");
    for (const name of ["MCP"]) {
      const item = within(nav).getByRole("link", {
        name: new RegExp(`^${name}\\s*\\(준비 중\\)$`),
      });
      expect(item).toHaveAttribute("aria-disabled", "true");
      expect(item).not.toHaveAttribute("href");
    }
    // FEAT-016 AC-24: 버킷은 /buckets로 간다
    expect(within(nav).getByRole("link", { name: "버킷" })).toHaveAttribute(
      "href",
      "/buckets",
    );
    // FEAT-018 AC-17
    expect(
      within(nav).getByRole("link", { name: "공유한 페이지" }),
    ).toHaveAttribute("href", "/publications");
    // 카테고리·미분류 메뉴는 두지 않는다(내 링크의 카테고리 칩, 2026-11-21)
    expect(within(nav).queryByText(/카테고리|미분류/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "알림 (준비 중)" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("HOME-02 v5: 사이드바 없이 메뉴·검색·계정이 위쪽 막대(header) 하나에 있다", () => {
    render(
      <AppShell account={<button type="button">계정 메뉴</button>}>
        본문
      </AppShell>,
    );
    const header = screen.getByRole("banner");
    expect(
      within(header).getByRole("navigation", { name: "주요 메뉴" }),
    ).toBeInTheDocument();
    expect(within(header).getByLabelText("검색 (준비 중)")).toBeDisabled();
    expect(
      within(header).getByRole("button", { name: "계정 메뉴" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /사이드바/ }),
    ).not.toBeInTheDocument();
  });

  it("계정 버튼은 위쪽 막대에 둔다", () => {
    render(
      <AppShell account={<button type="button">계정 메뉴</button>}>
        본문
      </AppShell>,
    );
    expect(
      screen.getByRole("button", { name: "계정 메뉴" }),
    ).toBeInTheDocument();
  });
});
