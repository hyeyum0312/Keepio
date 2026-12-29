import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SaveLinkCard } from "./SaveLinkCard";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

// FEAT-008 AC-18: 저장 카드의 "추가 정보"에서 카테고리를 고르면 저장할 때 함께 보낸다
describe("링크 저장 시 카테고리 (FEAT-008 AC-18)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("추가 정보에서 카테고리를 고르면 categoryId를 함께 보내고, 저장 뒤에는 접히고 비워진다. '선택 안 함'이면 보내지 않는다", async () => {
    const bodies: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const path = new URL(String(input), "http://local").pathname;
        if (path === "/api/categories") {
          return json(200, {
            items: [
              { id: "c-1", name: "디자인", bookmarkCount: 2, pinned: false },
              { id: "c-2", name: "모션", bookmarkCount: 1, pinned: false },
            ],
            totalCount: 3,
            uncategorizedCount: 0,
          });
        }
        if (init.method === "POST") {
          bodies.push(JSON.parse(String(init.body)));
          return json(201, { id: "b-1" });
        }
        return json(200, { items: [], nextCursor: null });
      }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
    });
    render(
      <QueryClientProvider client={client}>
        <SaveLinkCard />
      </QueryClientProvider>,
    );

    await userEvent.type(
      screen.getByLabelText("저장할 링크나 글"),
      "https://example.com/a",
    );
    await userEvent.click(
      screen.getByRole("switch", { name: "추가 정보 입력하기 (선택)" }),
    );
    const picker = screen.getByRole("button", { name: /카테고리/ });
    await userEvent.click(picker);
    await userEvent.click(
      await screen.findByRole("option", { name: /디자인/ }),
    );
    expect(picker).toHaveTextContent("디자인");

    // 골랐다가 "선택 안 함"으로 풀 수 있다 → 다시 고른다
    await userEvent.click(picker);
    await userEvent.click(
      screen.getByRole("button", { name: "선택 안 함(미분류)" }),
    );
    expect(picker).toHaveTextContent("카테고리 선택");
    await userEvent.click(picker);
    await userEvent.click(screen.getByRole("option", { name: /모션/ }));

    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    await vi.waitFor(() =>
      expect(bodies[0]).toEqual({
        url: "https://example.com/a",
        categoryId: "c-2",
      }),
    );
    await vi.waitFor(() =>
      expect(
        screen.getByRole("switch", { name: "추가 정보 입력하기 (선택)" }),
      ).toHaveAttribute("aria-checked", "false"),
    );

    // 다음 저장은 미분류(카테고리를 비웠다). 칸은 비워졌지만 user-event가 기억한 값이 남아 있어 한 번 지우고 친다
    const url = screen.getByLabelText("저장할 링크나 글");
    expect(url).toHaveValue("");
    await userEvent.clear(url);
    await userEvent.type(
      screen.getByLabelText("저장할 링크나 글"),
      "https://example.com/b",
    );
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    await vi.waitFor(() =>
      expect(bodies[1]).toEqual({ url: "https://example.com/b" }),
    );
  });
});
