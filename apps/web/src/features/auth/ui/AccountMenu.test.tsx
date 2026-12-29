import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AccountMenu } from "./AccountMenu";

function renderMenu(props: Parameters<typeof AccountMenu>[0] = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({ id: "u1", email: "a@b.c", emailVerified: true }),
          { status: 200 },
        ),
    ),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AccountMenu {...props} />
    </QueryClientProvider>,
  );
}

describe("계정 메뉴 (FEAT-009)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("개발용 링크를 넘기면 디자인(새 탭)·와이어프레임이 메뉴에 보이고, 없으면 섹션이 없다 (2026-12-04)", async () => {
    const { unmount } = renderMenu({
      devLinks: [
        { label: "디자인", href: "https://example.com/d", external: true },
        { label: "와이어프레임", href: "/preview/wireflow" },
      ],
    });
    await userEvent.click(screen.getByLabelText("계정 메뉴"));
    const menu = screen.getByText("개발용").parentElement!;
    const design = within(menu).getByRole("link", { name: /디자인/ });
    expect(design).toHaveAttribute("href", "https://example.com/d");
    expect(design).toHaveAttribute("target", "_blank");
    expect(
      within(menu).getByRole("link", { name: "와이어프레임" }),
    ).toHaveAttribute("href", "/preview/wireflow");
    unmount();

    renderMenu();
    await userEvent.click(screen.getByLabelText("계정 메뉴"));
    expect(screen.queryByText("개발용")).not.toBeInTheDocument();
  });

  it("[설정]이 /settings로 간다 (FEAT-019 AC-06)", async () => {
    renderMenu();
    await userEvent.click(screen.getByLabelText("계정 메뉴"));
    expect(screen.getByRole("link", { name: "설정" })).toHaveAttribute(
      "href",
      "/settings",
    );
  });
});
