import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/shared/ui/Toast";
import { AiOrganize } from "./AiOrganize";

const DESIGN = { id: "c-1", name: "디자인", bookmarkCount: 1, pinned: false };
const DEV = { id: "c-2", name: "개발", bookmarkCount: 1, pinned: false };

function bookmark(id: string, over: object = {}) {
  return {
    id,
    kind: "link",
    url: `https://${id}.com/`,
    normalizedUrl: `https://${id}.com/`,
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date().toISOString(),
    deletedAt: null,
    title: null,
    displayTitle: id,
    titleSource: "page",
    favorite: false,
    categoryId: null,
    category: null,
    tags: [],
    buckets: [],
    thumbnail: { status: "failed", url: null, sourceUrl: null },
    faviconUrl: null,
    ...over,
  };
}

const RESULT = {
  items: [
    { bookmark: bookmark("one"), categoryId: "c-1", source: "ai" },
    {
      bookmark: bookmark("two", { titleSource: "site" }),
      categoryId: "c-2",
      source: "history",
    },
    { bookmark: bookmark("three"), categoryId: null, source: "none" },
  ],
  moreCount: 4,
  remainingToday: 3,
};

type Call = { path: string; body: unknown; signal?: AbortSignal | null };

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

function setup({
  status = { enabled: true, remainingToday: 4 },
  uncategorizedCount = 3,
  items = [DESIGN, DEV],
  suggest = () => Promise.resolve(json(200, RESULT)),
  skip = 0,
}: {
  status?: object;
  uncategorizedCount?: number;
  items?: object[];
  suggest?: () => Promise<Response>;
  skip?: number;
} = {}) {
  const posts: Call[] = [];
  const changed = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const path = new URL(String(input), "http://local").pathname;
      if (init.method === "POST") {
        const body =
          typeof init.body === "string"
            ? (JSON.parse(init.body) as { items: unknown[] })
            : { items: [] };
        posts.push({ path, body, signal: init.signal });
        if (path.endsWith("/suggestions")) return suggest();
        if (path.endsWith("/apply"))
          return json(200, { applied: body.items.slice(skip) });
        return json(200, { undoneCount: body.items.length });
      }
      if (path === "/api/ai-organize") return json(200, status);
      if (path === "/api/categories")
        return json(200, {
          items,
          totalCount: 5,
          uncategorizedCount,
          favoriteCount: 0,
        });
      return json(200, { items: [], nextCursor: null });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AiOrganize onChanged={changed} />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { posts, changed, ...view };
}

const openButton = () =>
  screen.findByRole("button", { name: "AI로 한 번에 정리" });

async function openList() {
  window.localStorage.setItem("keepio.aiOrganize.noticeSeen", "1");
  await userEvent.click(await openButton());
  return screen.findByRole("dialog", { name: "AI 제안 1개" });
}

describe("AI로 한 번에 정리 (FEAT-021, LINK-04)", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["꺼져 있으면", { status: { enabled: false, remainingToday: 0 } }],
    ["미분류가 1개면", { uncategorizedCount: 1 }],
    ["카테고리가 없으면", { items: [] }],
  ])("AC-01: %s 버튼이 없다", async (_name, options) => {
    setup(options);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("AC-02: 처음에는 보내는 정보를 알리고 [시작]을 눌러야 보낸다. 다음부터는 바로 시작한다", async () => {
    const { posts } = setup();
    await userEvent.click(await openButton());
    const notice = screen.getByRole("dialog", { name: "AI로 한 번에 정리" });
    expect(notice).toHaveTextContent("메모와 이미지는 보내지 않아요");
    await userEvent.click(within(notice).getByRole("button", { name: "취소" }));
    expect(posts).toHaveLength(0);

    await userEvent.click(await openButton());
    await userEvent.click(screen.getByRole("button", { name: "시작" }));
    const list = await screen.findByRole("dialog", { name: "AI 제안 1개" });
    await userEvent.click(within(list).getByRole("button", { name: "취소" }));
    await userEvent.click(await openButton());
    await screen.findByRole("dialog", { name: "AI 제안 1개" });
    expect(posts).toHaveLength(2);
  });

  it("AC-05·06: 출처를 글자로 구분하고, 고른 것만 센다. 뺀 줄은 빠진다", async () => {
    setup();
    const list = await openList();
    const [one, two, three] = within(list).getAllByRole("listitem");
    expect(one).toHaveTextContent("AI 제안");
    expect(two).toHaveTextContent("전에 넣은 곳");
    expect(two).toHaveTextContent("내용을 읽지 못했어요");
    expect(three).toHaveTextContent("직접 골라 주세요");
    expect(list).toHaveTextContent("4개 더 있어요");
    expect(
      within(list).getByRole("button", { name: "2개 적용" }),
    ).toBeEnabled();
    await userEvent.click(
      within(list).getByRole("button", { name: "이번 정리에서 빼기: one" }),
    );
    expect(
      within(list).getByRole("button", { name: "1개 적용" }),
    ).toBeInTheDocument();
  });

  it("AC-06·08·09: 직접 고른 것까지 보내고, 실제로 바뀐 것만 되돌린다", async () => {
    const { posts, changed } = setup({ skip: 1 });
    const list = await openList();
    const three = within(list).getAllByRole("listitem")[2];
    await userEvent.click(
      within(three).getByRole("button", { name: /카테고리 선택/ }),
    );
    await userEvent.click(
      await within(three).findByRole("option", { name: /개발/ }),
    );
    expect(three).toHaveTextContent("직접 고름");
    await userEvent.click(
      within(list).getByRole("button", { name: "3개 적용" }),
    );
    const undo = await screen.findByRole("button", { name: "되돌리기" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/2개를 정리했어요. 1개는 그사이 바뀌어/).length,
    ).toBeGreaterThan(0);
    // jsdom에는 포인터 캡처가 없어 토스트 버튼은 클릭만 보낸다
    fireEvent.click(undo);
    await waitFor(() => expect(posts).toHaveLength(3));
    // AC-14: 적용과 되돌리기 뒤에 바뀐 항목을 알린다
    await waitFor(() =>
      expect(changed.mock.calls).toEqual([
        [["two", "three"]],
        [["two", "three"]],
      ]),
    );
    const one = { bookmarkId: "one", categoryId: "c-1" };
    const rest = [
      { bookmarkId: "two", categoryId: "c-2" },
      { bookmarkId: "three", categoryId: "c-2" },
    ];
    expect(posts[1].body).toEqual({ items: [one, ...rest] });
    expect(posts[2]).toMatchObject({
      path: "/api/ai-organize/undo",
      body: { items: rest },
    });
  });

  it("AC-10: 다 쓰면 누를 수 없고 이유를 보여 준다", async () => {
    setup({ status: { enabled: true, remainingToday: 0 } });
    expect(
      await screen.findByRole("button", {
        name: "오늘은 다 썼어요 · 내일 다시 쓸 수 있어요",
      }),
    ).toBeDisabled();
  });

  it("AC-11: 실패하면 서버 문구와 [다시 시도]를 보여 준다", async () => {
    let first = true;
    setup({
      suggest: () => {
        const res = first
          ? json(503, {
              code: "AI_UNAVAILABLE",
              message: "지금은 정리하지 못했어요. 바뀐 것은 없어요.",
            })
          : json(200, RESULT);
        first = false;
        return Promise.resolve(res);
      },
    });
    window.localStorage.setItem("keepio.aiOrganize.noticeSeen", "1");
    await userEvent.click(await openButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "지금은 정리하지 못했어요. 바뀐 것은 없어요.",
    );
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(
      await screen.findByRole("dialog", { name: "AI 제안 1개" }),
    ).toBeInTheDocument();
  });

  it("AC-11: 정리하는 중에 닫거나 화면을 떠나면 요청을 끊는다", async () => {
    window.localStorage.setItem("keepio.aiOrganize.noticeSeen", "1");
    const { posts, unmount } = setup({ suggest: () => new Promise(() => {}) });
    await userEvent.click(await openButton());
    expect(screen.getByRole("status")).toHaveTextContent("살펴보는 중");
    await userEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(posts[0].signal?.aborted).toBe(true);
    await userEvent.click(await openButton());
    unmount();
    expect(posts[1].signal?.aborted).toBe(true);
  });
});
