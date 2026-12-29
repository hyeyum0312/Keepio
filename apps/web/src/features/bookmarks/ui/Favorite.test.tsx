import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AllLinks } from "./AllLinks";

// FEAT-015 즐겨찾기 ★ · ⋯ 메뉴 공유(LINK-01 2026-12-01)
function item(n: number, favorite = false) {
  return {
    id: `id-${n}`,
    url: `https://example.com/${n}`,
    normalizedUrl: `https://example.com/${n}`,
    kind: "link",
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    deletedAt: null,
    title: null,
    displayTitle: `레퍼런스 ${n}`,
    titleSource: "page",
    categoryId: null,
    category: null,
    tags: [],
    buckets: [],
    favorite,
    thumbnail: { status: "failed", url: null, sourceUrl: null },
    faviconUrl: null,
  };
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

function setup({ patchStatus = 200 } = {}) {
  const calls: { method: string; url: string; body?: unknown }[] = [];
  // 서버처럼 ★ 상태를 기억한다(다시 받은 목록에 반영)
  const favorites = new Set(["id-1"]);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const url = String(input);
      calls.push({
        method,
        url,
        body: init.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (url.includes("/api/categories"))
        return json(200, {
          items: [],
          totalCount: 2,
          uncategorizedCount: 2,
          favoriteCount: 1,
        });
      if (method === "PATCH") {
        const id = url.split("/").pop() ?? "";
        const on = (JSON.parse(String(init.body)) as { favorite: boolean })
          .favorite;
        if (patchStatus === 200) {
          if (on) favorites.add(id);
          else favorites.delete(id);
        }
        return patchStatus === 200
          ? json(200, item(Number(id.slice(3)), on))
          : json(patchStatus, {
              code: "NOT_FOUND",
              message: "링크를 찾을 수 없어요.",
            });
      }
      if (url.includes("favorite=true"))
        return json(200, { items: [item(1, true)], nextCursor: null });
      return json(200, {
        items: [item(2, favorites.has("id-2")), item(1, favorites.has("id-1"))],
        nextCursor: null,
      });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });
  render(
    <QueryClientProvider client={client}>
      <AllLinks />
    </QueryClientProvider>,
  );
  return { calls };
}

describe("즐겨찾기 ★ (FEAT-015)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("줄마다 ★ 버튼이 있고(켜짐은 눌림 상태), 누르면 바로 바뀌며 favorite를 보낸다", async () => {
    const { calls } = setup();
    const off = await screen.findByRole("button", {
      name: "즐겨찾기: 레퍼런스 2",
    });
    expect(off).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: "즐겨찾기: 레퍼런스 1" }),
    ).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(off);
    expect(off).toHaveAttribute("aria-pressed", "true");
    await vi.waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")).toMatchObject({
        url: expect.stringContaining("/api/bookmarks/id-2"),
        body: { favorite: true },
      }),
    );
  });

  it("실패하면 원래 모양으로 돌아가고 서버 문구를 보여 준다", async () => {
    setup({ patchStatus: 404 });
    const off = await screen.findByRole("button", {
      name: "즐겨찾기: 레퍼런스 2",
    });
    await userEvent.click(off);
    expect(
      await screen.findByText("링크를 찾을 수 없어요."),
    ).toBeInTheDocument();
    expect(off).toHaveAttribute("aria-pressed", "false");
  });

  it("칩 줄 첫 칩 ★ 즐겨찾기 칩(수 포함)을 누르면 즐겨찾기만 받는다", async () => {
    const { calls } = setup();
    const chips = await screen.findByRole("group", { name: "카테고리" });
    const fav = await within(chips).findByRole("button", {
      name: /즐겨찾기\s*1/,
    });
    // 맨 앞 고정 [+ 카테고리]·[관리] 다음의 첫 칩(2026-12-04)
    const chipButtons = within(chips)
      .getAllByRole("button")
      .filter((b) => !["카테고리", "관리"].includes(b.textContent ?? ""));
    expect(chipButtons[0]).toBe(fav);
    await userEvent.click(fav);
    await vi.waitFor(() =>
      expect(
        calls.some(
          (c) => c.method === "GET" && c.url.includes("favorite=true"),
        ),
      ).toBe(true),
    );
    expect(
      await screen.findByRole("heading", { name: /^즐겨찾기/ }),
    ).toBeInTheDocument();
  });
});

describe("⋯ 메뉴 공유", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("메뉴는 수정 · 공유 · 삭제. PC는 주소를 복사하고 알림을 띄운다", async () => {
    const user = userEvent.setup();
    setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);
    await user.click(
      await screen.findByRole("button", { name: "더보기: 레퍼런스 2" }),
    );
    const menu = screen.getByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((m) => m.textContent),
    ).toEqual(["수정", "공유", "삭제"]);
    await user.click(within(menu).getByRole("menuitem", { name: "공유" }));
    expect(writeText).toHaveBeenCalledWith("https://example.com/2");
    expect(await screen.findByText("링크를 복사했어요.")).toBeInTheDocument();
  });
});
