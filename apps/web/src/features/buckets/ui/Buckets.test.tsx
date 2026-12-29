import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddToBucketModal } from "./AddToBucketModal";
import { BucketCompare } from "./BucketCompare";
import { BucketDetail } from "./BucketDetail";
import { BucketsHome } from "./BucketsHome";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
}));

function json(status: number, body: unknown) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function bucket(n: number, extra: object = {}) {
  return {
    id: `b${n}`,
    title: `버킷 ${n}`,
    description: n === 1 ? "리브랜딩 시안 전에 톤 잡기용" : null,
    coverArt: null,
    itemCount: 3,
    createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    updatedAt: new Date().toISOString(),
    publication: null,
    ...extra,
  };
}

function link(n: number) {
  return {
    id: `l${n}`,
    url: `https://site${n}.example/page`,
    normalizedUrl: `https://site${n}.example/page`,
    kind: "link",
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    deletedAt: null,
    title: null,
    displayTitle: `링크 ${n}`,
    titleSource: "page",
    categoryId: null,
    category: null,
    tags: [],
    favorite: false,
    buckets: [{ id: "b1", title: "버킷 1" }],
    thumbnail: { status: "failed", url: null, sourceUrl: null },
    faviconUrl: null,
  };
}

function item(n: number, note: string | null = null) {
  return {
    bookmark: link(n),
    position: n - 1,
    note,
    addedAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
  };
}

type Call = { method: string; path: string; search: string; body?: unknown };

// 서버 흉내: 경로·메서드로 나눈다. routes의 키는 "METHOD /path"
function stubServer(routes: Record<string, (call: Call) => Response>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = new URL(String(input), "http://local");
      const call: Call = {
        method: init.method ?? "GET",
        path: url.pathname,
        search: url.search,
        body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
      };
      calls.push(call);
      const handler = routes[`${call.method} ${call.path}`];
      return handler ? handler(call) : json(404, { message: "없음" });
    }),
  );
  return calls;
}

function renderWithClient(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  push.mockReset();
  replace.mockReset();
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(() => vi.unstubAllGlobals());

describe("BKT-01 버킷 목록 (FEAT-016)", () => {
  it("AC-02: 카드는 이름·링크 수·설명이고 상세로 간다. 정렬을 바꾸면 서버에 sort로 묻는다", async () => {
    const calls = stubServer({
      "GET /api/buckets": () => json(200, { items: [bucket(1), bucket(2)] }),
    });
    renderWithClient(<BucketsHome />);
    const card = await screen.findByRole("link", { name: /버킷 1/ });
    expect(card).toHaveAttribute("href", "/buckets/b1");
    expect(within(card).getByText(/링크 3개/)).toBeInTheDocument();
    expect(
      within(card).getByText("리브랜딩 시안 전에 톤 잡기용"),
    ).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("정렬"), "name");
    await waitFor(() =>
      expect(calls.some((c) => c.search.includes("sort=name"))).toBe(true),
    );
  });

  it("AC-03: 버킷이 없으면 빈 안내. 만들기 모달은 이름이 있어야 [만들기]를 누를 수 있고, 만들면 그 버킷 상세로 간다", async () => {
    const calls = stubServer({
      "GET /api/buckets": () => json(200, { items: [] }),
      "POST /api/buckets": (c) =>
        json(201, bucket(9, { title: (c.body as { title: string }).title })),
    });
    renderWithClient(<BucketsHome />);
    expect(await screen.findByText("아직 버킷이 없어요")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /첫 버킷 만들기/ }),
    );
    const dialog = screen.getByRole("dialog", { name: "새 버킷" });
    const create = within(dialog).getByRole("button", { name: "만들기" });
    expect(create).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText("이름"), "  여행  ");
    expect(within(dialog).getByText("2/40")).toBeInTheDocument();
    await userEvent.click(create);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/buckets/b9"));
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      title: "여행",
      description: "",
    });
  });

  it("AC-03: 입력이 있는 채로 닫으면 버릴지 묻는다", async () => {
    stubServer({ "GET /api/buckets": () => json(200, { items: [] }) });
    renderWithClient(<BucketsHome />);
    await userEvent.click(
      await screen.findByRole("button", { name: /첫 버킷 만들기/ }),
    );
    const dialog = screen.getByRole("dialog", { name: "새 버킷" });
    await userEvent.type(within(dialog).getByLabelText("이름"), "a");
    await userEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    expect(
      screen.getByRole("dialog", { name: "작성 중인 내용을 버릴까요?" }),
    ).toBeInTheDocument();
  });
});

describe("BKT-02 버킷 상세 (FEAT-016)", () => {
  function detailServer(
    items = [item(1, "타이포 참고"), item(2), item(3)],
    extra: object = {},
  ) {
    return stubServer({
      "GET /api/buckets/b1": () => json(200, bucket(1, extra)),
      "GET /api/buckets/b1/items": () => json(200, { items }),
      "PUT /api/buckets/b1/order": () => json(204, null),
      "PATCH /api/buckets/b1/items/l2": (c) =>
        json(200, {
          bookmarkId: "l2",
          note: (c.body as { note: string }).note,
        }),
      "POST /api/buckets/b1/items/remove": () => json(200, { removedCount: 1 }),
    });
  }

  it("AC-13: 직접 순서가 기본이라 순번과 끌기 손잡이가 보이고, 다른 정렬이면 숨긴다", async () => {
    const calls = detailServer();
    renderWithClient(<BucketDetail id="b1" />);
    expect(
      await screen.findByRole("button", {
        name: "순서 바꾸기: 링크 1 — 1번째",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "순서 바꾸기: 링크 3 — 3번째" }),
    ).toBeInTheDocument();
    // AI에서 활용은 아직 없어 그리지 않는다
    expect(
      screen.queryByRole("button", { name: /AI에서 활용/ }),
    ).not.toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("정렬"), "title");
    await waitFor(() =>
      expect(calls.some((c) => c.search.includes("sort=title"))).toBe(true),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /^순서 바꾸기/ }),
      ).not.toBeInTheDocument(),
    );
  });

  it("AC-14: ⋯ → 맨 위로는 보이는 링크 전부를 새 순서로 보낸다", async () => {
    const calls = detailServer();
    renderWithClient(<BucketDetail id="b1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "더보기: 링크 3" }),
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "맨 위로" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
        bookmarkIds: ["l3", "l1", "l2"],
      }),
    );
  });

  it("AC-15: 저장된 메모는 회색 칸, 빈 링크는 '+ 메모'로 그 자리에서 쓰고 저장한다", async () => {
    const calls = detailServer();
    renderWithClient(<BucketDetail id="b1" />);
    expect(
      await screen.findByRole("button", { name: "메모 수정: 링크 1" }),
    ).toHaveTextContent("타이포 참고");
    await userEvent.click(
      screen.getByRole("button", { name: "메모 쓰기: 링크 2" }),
    );
    const field = screen.getByLabelText("이 버킷 메모: 링크 2");
    await userEvent.type(field, "1번이랑 비교");
    expect(screen.getByText(/이 버킷에서만 보여요 · 7\/500/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
        note: "1번이랑 비교",
      }),
    );
  });

  it("AC-16·ADR-018: ⋯ 메뉴에는 링크 삭제가 없고 버킷에서 빼기가 있다", async () => {
    const calls = detailServer();
    renderWithClient(<BucketDetail id="b1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "더보기: 링크 2" }),
    );
    const menu = screen.getByRole("menu");
    expect(
      within(menu).queryByRole("menuitem", { name: /^삭제/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      within(menu).getByRole("menuitem", { name: "버킷에서 빼기" }),
    );
    await waitFor(() =>
      expect(
        calls.find((c) => c.path === "/api/buckets/b1/items/remove")?.body,
      ).toEqual({ bookmarkIds: ["l2"] }),
    );
  });

  it("AC-17·19: [비교]는 2~4개일 때만 누를 수 있고, 누르면 비교 화면으로 간다", async () => {
    detailServer();
    renderWithClient(<BucketDetail id="b1" />);
    await userEvent.click(
      await screen.findByRole("checkbox", { name: "선택: 링크 1" }),
    );
    const bar = screen.getByRole("toolbar", { name: "선택한 링크 작업" });
    const compare = within(bar).getByRole("button", { name: "비교" });
    expect(compare).toBeDisabled();
    expect(
      within(bar).queryByRole("button", { name: /^삭제/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "선택: 링크 3" }),
    );
    expect(compare).toBeEnabled();
    await userEvent.click(compare);
    expect(push).toHaveBeenCalledWith("/buckets/b1/compare?ids=l1,l3");
  });

  const publication = {
    slug: "7hQ2mXc9Tk",
    active: true,
    showNotes: true,
    publishedAt: new Date().toISOString(),
  };

  it("FEAT-018 AC-07: 링크가 있으면 [공유 페이지 만들기], 0개면 숨긴다", async () => {
    detailServer();
    const { unmount } = renderWithClient(<BucketDetail id="b1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "공유 페이지 만들기" }),
    );
    expect(
      screen.getByRole("dialog", { name: "공유 페이지 만들기" }),
    ).toBeInTheDocument();
    unmount();

    detailServer([], { itemCount: 0 });
    renderWithClient(<BucketDetail id="b1" />);
    await screen.findByText("아직 링크가 없어요");
    expect(
      screen.queryByRole("button", { name: /공유/ }),
    ).not.toBeInTheDocument();
  });

  it("FEAT-018 AC-07·21: 공유 중이면 표시와 [공유 관리]가 있고, 메모 안내와 삭제 확인 문구가 바뀐다", async () => {
    detailServer(undefined, { publication });
    renderWithClient(<BucketDetail id="b1" />);
    expect(await screen.findByText("공유 중")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "공유 관리" }),
    ).toBeInTheDocument();
    await userEvent.click(
      await screen.findByRole("button", { name: "메모 쓰기: 링크 2" }),
    );
    expect(screen.getByText(/공유 페이지에도 보여요/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /^버킷 메뉴/ }));
    await userEvent.click(screen.getByRole("menuitem", { name: "버킷 삭제" }));
    expect(screen.getByText(/공유 페이지도 닫혀요/)).toBeInTheDocument();
  });

  it("링크가 0개면 빈 안내와 [링크 추가]만 보이고 고르기·정렬·비교하기는 숨긴다", async () => {
    detailServer([]);
    renderWithClient(<BucketDetail id="b1" />);
    expect(await screen.findByText("아직 링크가 없어요")).toBeInTheDocument();
    expect(screen.queryByLabelText("정렬")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /비교하기/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "이 버킷의 링크 모두 선택" }),
    ).not.toBeInTheDocument();
  });
});

describe("버킷에 추가 모달 (FEAT-016 AC-10)", () => {
  it("이미 들어 있는 수를 보여 주고, 모두 들어 있는 버킷은 고를 수 없다. 고른 버킷들에 한 번에 넣는다", async () => {
    const calls = stubServer({
      "GET /api/buckets": () =>
        json(200, {
          items: [
            bucket(1, { containsCount: 2 }),
            bucket(2, { containsCount: 1 }),
            bucket(3, { containsCount: 0 }),
          ],
        }),
      "POST /api/bucket-items": () =>
        json(200, {
          results: [
            { bucketId: "b2", addedCount: 1, skippedCount: 1 },
            { bucketId: "b3", addedCount: 2, skippedCount: 0 },
          ],
        }),
    });
    const onClose = vi.fn();
    renderWithClient(
      <AddToBucketModal bookmarkIds={["l1", "l2"]} onClose={onClose} />,
    );
    expect(await screen.findByText(/모두 들어 있음/)).toBeInTheDocument();
    expect(screen.getByText(/고른 링크 중 1개 들어 있음/)).toBeInTheDocument();
    expect(calls[0]?.search).toContain("bookmarkIds=l1%2Cl2");
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes[0]).toBeChecked();
    expect(boxes[0]).toBeDisabled();
    await userEvent.click(boxes[1]!);
    await userEvent.click(boxes[2]!);
    await userEvent.click(
      screen.getByRole("button", { name: "2개 버킷에 넣기" }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledWith(true));
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      bucketIds: ["b2", "b3"],
      bookmarkIds: ["l1", "l2"],
    });
  });
});

describe("BKT-03 비교 (FEAT-016)", () => {
  it("AC-20·21: 고른 링크를 버킷 순서대로 놓고, 메모는 입력이 멈추면 저장한다. 없는 ID는 무시한다", async () => {
    const calls = stubServer({
      "GET /api/buckets/b1": () => json(200, bucket(1)),
      "GET /api/buckets/b1/items": () =>
        json(200, { items: [item(1), item(2, "기존 메모"), item(3)] }),
      "PATCH /api/buckets/b1/items/l3": (c) =>
        json(200, {
          bookmarkId: "l3",
          note: (c.body as { note: string }).note,
        }),
    });
    renderWithClient(
      <BucketCompare id="b1" initialIds={["l3", "l2", "nope"]} />,
    );
    const columns = await screen.findAllByRole("article");
    expect(columns.map((c) => c.getAttribute("aria-label"))).toEqual([
      "링크 2",
      "링크 3",
    ]);
    expect(within(columns[0]!).getByText("버킷 2번째")).toBeInTheDocument();
    expect(within(columns[0]!).getByDisplayValue("기존 메모")).toBeVisible();

    await userEvent.type(
      within(columns[1]!).getByLabelText("이 버킷 메모: 링크 3"),
      "톤 비교",
    );
    await waitFor(
      () =>
        expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
          note: "톤 비교",
        }),
      { timeout: 2500 },
    );
  });

  it("AC-22: 고른 링크가 1개 이하면 상세로 돌아간다", async () => {
    stubServer({
      "GET /api/buckets/b1": () => json(200, bucket(1)),
      "GET /api/buckets/b1/items": () => json(200, { items: [item(1)] }),
    });
    renderWithClient(<BucketCompare id="b1" initialIds={["l1"]} />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/buckets/b1"));
  });
});
