import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Home } from "./Home";

// FEAT-016. 홈 "+ 새 버킷" 타일은 만들면 버킷 상세로 이동한다(라우터 흉내)
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));
import { HomePreview } from "./HomePreview";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

type Thumb = {
  status: "pending" | "ready" | "failed";
  url: string | null;
  sourceUrl?: string | null;
};

function link(n: number): {
  id: string;
  url: string;
  normalizedUrl: string;
  kind: string;
  bodyPreview: null;
  bodyLength: null;
  createdAt: string;
  deletedAt: null;
  title: null;
  displayTitle: string;
  tags: never[];
  buckets: never[];
  thumbnail: Thumb;
  faviconUrl?: string | null;
  categoryId?: string | null;
  favorite?: boolean;
} {
  return {
    id: `id-${n}`,
    url: `https://site${n}.example/page`,
    normalizedUrl: `https://site${n}.example/page`,
    kind: "link",
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    deletedAt: null,
    // FEAT-010 필드. 제목이 없으면 서버가 도메인을 표시 제목으로 준다
    title: null,
    displayTitle: `site${n}.example`,
    tags: [],
    buckets: [],
    thumbnail: { status: "failed", url: null },
    // FEAT-008. 카테고리를 정하지 않은 링크(미분류)
    categoryId: null,
  };
}

type Category = {
  id: string;
  name: string;
  bookmarkCount: number;
  pinned: boolean;
};

// 실패·다음 페이지 흉내(테스트 중에 바꿔 다시 시도를 확인할 수 있게 같은 객체를 읽는다)
type ServerOptions = {
  // 링크 목록 첫 페이지 조회 실패
  failLinks?: boolean;
  failCategories?: boolean;
  // 링크 수정(PATCH) 실패 상태 코드
  patchStatus?: number;
  // 링크 수정 응답을 이 약속이 풀릴 때까지 늦춘다(요청 중 상태 확인)
  patchGate?: Promise<void>;
  // 공유 중인 페이지(FEAT-018). 기본은 없음
  publications?: object[];
  // 커서별 다음 페이지. "fail"이면 그 페이지 조회 실패. 없는 커서는 응답하지 않는다(받는 중)
  pages?: Record<
    string,
    { items: ReturnType<typeof link>[]; nextCursor: string | null } | "fail"
  >;
};
const SERVER_ERROR = { statusCode: 500, message: "서버 오류(테스트)" };

// 서버 흉내: 경로로 나눈다(링크 목록·카테고리 목록·카테고리 만들기·링크 수정)
function renderHome(
  items: ReturnType<typeof link>[],
  nextCursor: string | null = null,
  openSave = false,
  categories: Category[] = [],
  buckets: object[] = [],
  server: ServerOptions = {},
) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const path = new URL(String(input), "http://local").pathname;
      const body =
        typeof init.body === "string" ? JSON.parse(init.body) : undefined;
      calls.push({ method, path, body });
      // FEAT-016. 버킷 목록(기본은 없음 → 홈은 "+ 첫 버킷 만들기" 타일만)
      if (path === "/api/buckets") return json(200, { items: buckets });
      if (path === "/api/publications") {
        return json(200, { items: server.publications ?? [] });
      }
      if (path === "/api/categories") {
        if (method === "POST") {
          const name = (body as { name: string }).name;
          return json(201, { id: "c-new", name, bookmarkCount: 0 });
        }
        if (server.failCategories) return json(500, SERVER_ERROR);
        return json(200, { items: categories });
      }
      if (method === "PATCH") {
        await server.patchGate;
        if (server.patchStatus) return json(server.patchStatus, SERVER_ERROR);
        const target = items.find((i) => path.endsWith(`/${i.id}`));
        if (
          target &&
          typeof (body as { favorite?: unknown })?.favorite === "boolean"
        ) {
          target.favorite = (body as { favorite: boolean }).favorite;
        }
        return json(200, target ?? items[0]);
      }
      // FEAT-015. 즐겨찾기 목록은 favorite인 것만
      if (new URL(String(input), "http://local").searchParams.get("favorite"))
        return json(200, {
          items: items.filter((i) => i.favorite),
          nextCursor: null,
        });
      const cursor = new URL(String(input), "http://local").searchParams.get(
        "cursor",
      );
      if (cursor) {
        const page = server.pages?.[cursor];
        if (!page) return new Promise<Response>(() => {});
        return page === "fail" ? json(500, SERVER_ERROR) : json(200, page);
      }
      if (server.failLinks) return json(500, SERVER_ERROR);
      return json(200, { items, nextCursor });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    calls,
    ...render(
      <QueryClientProvider client={client}>
        <Home openSave={openSave} />
      </QueryClientProvider>,
    ),
  };
}

// 화면 폭 흉내: 모바일이면 (max-width: 767px)가 맞는다
function stubWidth(mobile: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("max-width") ? mobile : !mobile,
    addEventListener() {},
    removeEventListener() {},
  }));
}

// 섹션 제목: 미분류가 남아 있으면 "정리할 링크", 다 정리했으면 "최근 추가한 링크"(AC-17)
const TRIAGE_HEADING = /정리할 링크|최근 추가한 링크/;

describe("홈 (FEAT-009)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("FEAT-015 AC-05: 즐겨찾기 1개는 가로 줄로 보이고 홈에서 ★을 해제할 수 있다", async () => {
    const fav = { ...link(1), favorite: true };
    const { calls, unmount } = renderHome([link(2), fav]);
    const heading = await screen.findByRole("heading", { name: /즐겨찾기/ });
    const section = heading.closest("section")!;
    const card = within(section).getByRole("link", { name: /site1\.example/ });
    expect(card).toHaveAttribute("href", "https://site1.example/page");
    expect(card).toHaveAttribute("target", "_blank");
    expect(within(section).getByRole("listitem")).toHaveClass("flex");
    const star = within(section).getByRole("button", {
      name: "즐겨찾기: site1.example",
    });
    expect(star).toHaveAttribute("aria-pressed", "true");
    expect(
      within(section).queryByRole("link", { name: /site2\.example/ }),
    ).not.toBeInTheDocument();
    expect(
      within(section).getByRole("link", { name: "즐겨찾기 전체 보기" }),
    ).toHaveAttribute("href", "/links?chip=favorite");
    await userEvent.click(star);
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: "PATCH",
        path: "/api/bookmarks/id-1",
        body: { favorite: false },
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: /즐겨찾기/ }),
      ).not.toBeInTheDocument(),
    );
    unmount();

    renderHome([link(2)]);
    await screen.findByRole("heading", { name: TRIAGE_HEADING });
    expect(
      screen.queryByRole("heading", { name: /즐겨찾기/ }),
    ).not.toBeInTheDocument();
  });

  it("FEAT-009 AC-14: 최근 추가한 링크가 있으면 그 뒤(옆 칸)에 즐겨찾기를 세로 목록으로 10개까지, 넘으면 맨 아래 전체 보기. 다 건너뛰면 카드 배열(최대 6개)", async () => {
    renderHome(
      Array.from({ length: 12 }, (_, i) => ({
        ...link(i + 1),
        favorite: true,
      })),
    );
    const triage = await screen.findByRole("heading", {
      name: TRIAGE_HEADING,
    });
    const favHeading = await screen.findByRole("heading", { name: /즐겨찾기/ });
    // 읽는 순서: 최근 추가한 링크 → 즐겨찾기
    expect(
      triage.compareDocumentPosition(favHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const section = favHeading.closest("section")!;
    expect(within(section).getAllByRole("listitem")).toHaveLength(10);
    expect(
      within(section).getByRole("link", { name: "… 즐겨찾기 전체 보기" }),
    ).toHaveAttribute("href", "/links?chip=favorite");
    expect(within(section).getByRole("list")).not.toHaveClass("md:grid");
    expect(
      within(section).getAllByRole("button", { name: /즐겨찾기:/ }),
    ).toHaveLength(10);

    for (let i = 0; i < 12; i++)
      await userEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    expect(
      screen.queryByRole("heading", { name: TRIAGE_HEADING }),
    ).not.toBeInTheDocument();
    const cards = screen
      .getByRole("heading", { name: /즐겨찾기/ })
      .closest("section")!;
    expect(within(cards).getByRole("list")).toHaveClass("md:grid");
    expect(within(cards).getAllByRole("listitem")).toHaveLength(6);
  });

  it("링크가 하나도 없으면 예시로 채운다: 세 섹션에 예시 표시, 카테고리 만들기, 버킷·공유용 링크 예시", async () => {
    renderHome([]);
    // 받는 동안에는 섹션이 "불러오는 중"으로 먼저 보이고, 빈 목록을 받으면 예시로 바뀐다
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: TRIAGE_HEADING }),
      ).toHaveTextContent("예시"),
    );
    expect(screen.getByRole("heading", { name: /버킷/ })).toHaveTextContent(
      "예시",
    );
    expect(
      screen.getByRole("heading", { name: /공유용 링크/ }),
    ).toHaveTextContent("예시");
    expect(
      screen.getByText("저장한 링크는 여기서 하나씩 정리해요"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /카테고리 만들기/ }),
    ).toHaveAttribute("aria-disabled", "true");
    // 버킷 카드와 공유용 링크에 같은 예시 이름이 있다
    expect(screen.getAllByText("여름 여행 레퍼런스")).toHaveLength(2);
    // 예시 공유용 링크는 누를 것이 없다
    expect(
      screen.queryByRole("button", { name: "링크 복사" }),
    ).not.toBeInTheDocument();
    // PC 저장 카드는 늘 맨 위에 있다
    expect(screen.getByRole("region", { name: "저장" })).toBeInTheDocument();
  });

  it("링크가 있으면 예시를 보여 주지 않고 개수를 보여 준다", async () => {
    renderHome([link(1)]);
    const heading = await screen.findByRole("heading", {
      name: TRIAGE_HEADING,
    });
    await screen.findByRole("link", { name: "site1.example" });
    expect(heading).not.toHaveTextContent("예시");
    expect(heading).toHaveTextContent("1개");
    expect(screen.getByRole("region", { name: "저장" })).toBeInTheDocument();
  });

  it("카테고리가 하나도 없으면 [카테고리 만들기] [저장] [건너뛰기] 순서. 저장은 만들기 전까지 누를 수 없다 (FEAT-008 AC-13)", async () => {
    renderHome([link(1)]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    const names = within(card)
      .getAllByRole("button")
      // 제목 옆 ⋯(제목 수정, 2026-12-04)은 아래 줄 버튼 순서와 따로 본다
      .filter((b) => !b.getAttribute("aria-label")?.endsWith("더 보기"))
      .map((b) => b.textContent?.trim());
    expect(names).toEqual(["카테고리 만들기", "저장", "건너뛰기"]);
    expect(
      within(card).getByRole("button", { name: "site1.example 더 보기" }),
    ).toBeInTheDocument();
    // 만들기는 누를 수 있고, 고를 카테고리가 없으니 저장만 막는다
    expect(
      within(card).getByRole("button", { name: "카테고리 만들기" }),
    ).not.toHaveAttribute("aria-disabled");
    expect(within(card).getByRole("button", { name: /^저장/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("FEAT-008 AC-13: 카테고리를 만들면 POST한 뒤 그 링크에 바로 적용한다", async () => {
    const { calls } = renderHome([link(1)]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });

    await userEvent.click(
      within(card).getByRole("button", { name: "카테고리 만들기" }),
    );
    await userEvent.type(
      within(card).getByRole("textbox", { name: "새 카테고리 이름" }),
      "브랜딩{Enter}",
    );

    await waitFor(() =>
      expect(
        calls.some((c) => c.method === "POST" && c.path === "/api/categories"),
      ).toBe(true),
    );
    const patch = await waitFor(() => {
      const found = calls.find((c) => c.method === "PATCH");
      expect(found).toBeDefined();
      return found!;
    });
    expect(patch.path).toBe("/api/bookmarks/id-1");
    expect(patch.body).toEqual({ categoryId: "c-new" });
  });

  it("미분류 링크를 먼저 보여 준다 (2026-11-22)", async () => {
    // 최근 저장 순으로는 id-1(카테고리 있음)이 먼저지만, 미분류인 id-2가 앞에 와야 한다
    renderHome([{ ...link(1), categoryId: "c-1" }, link(2)], null, false, [
      { id: "c-1", name: "디자인", bookmarkCount: 1, pinned: false },
    ]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    expect(within(card).getByRole("link")).toHaveAttribute(
      "href",
      "https://site2.example/page",
    );
  });

  it("FEAT-009 AC-18: 다 정리한 뒤(최근 추가한 링크)에는 카테고리를 칩으로만 보이고 [다음]만 둔다. ⋯ → 카테고리 변경으로 고르면 그 링크에 적용하고 넘기지 않는다", async () => {
    const { calls } = renderHome(
      [{ ...link(1), categoryId: "c-2" }],
      null,
      false,
      [
        { id: "c-1", name: "디자인", bookmarkCount: 0, pinned: false },
        { id: "c-2", name: "여행", bookmarkCount: 1, pinned: false },
      ],
    );
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    await waitFor(() =>
      expect(within(card).getByText("여행")).toBeInTheDocument(),
    );
    expect(
      within(card).queryByRole("button", { name: /^저장/ }),
    ).not.toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "다음" }),
    ).toBeInTheDocument();

    await userEvent.click(
      within(card).getByRole("button", { name: "site1.example 더 보기" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "카테고리 변경" }),
    );
    // 고르기 창이 바로 열린다
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "카테고리 고르기" })).getByRole(
        "option",
        { name: /디자인/ },
      ),
    );
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: "PATCH",
        path: "/api/bookmarks/id-1",
        body: { categoryId: "c-1" },
      }),
    );
    // 넘기지 않고 같은 링크에 바뀐 칩
    expect(within(card).getByText("디자인")).toBeInTheDocument();
    expect(
      within(card).getByRole("link", { name: "site1.example" }),
    ).toBeInTheDocument();
  });

  it("FEAT-008 AC-09·D-19: 정리할 링크가 남아 있으면 이미 정한 링크도 고르기에 그 카테고리가 골라진 채로 나온다", async () => {
    renderHome([link(2), { ...link(1), categoryId: "c-2" }], null, false, [
      { id: "c-1", name: "디자인", bookmarkCount: 0, pinned: false },
      { id: "c-2", name: "여행", bookmarkCount: 1, pinned: false },
    ]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    await waitFor(() =>
      expect(
        within(card).getByRole("button", { name: /카테고리 선택/ }),
      ).toBeInTheDocument(),
    );
    expect(
      within(card).getByRole("button", { name: "건너뛰기" }),
    ).toBeInTheDocument();
  });

  it("카테고리를 고를 수 있으면 [카테고리 선택] [저장] [건너뛰기] 순서 (미리보기)", async () => {
    render(<HomePreview />);
    const card = screen.getByRole("article", { name: "최근 추가한 링크" });
    // 고르기 버튼(현재 카테고리) → [저장] → [건너뛰기] 순서
    expect(
      within(card)
        .getAllByRole("button")
        .map((b) => b.textContent?.trim()),
    ).toEqual(["카테고리 선택", "저장", "건너뛰기"]);
  });

  it("링크 저장 카드는 링크가 있어도 맨 위에 있다", async () => {
    renderHome([link(1)]);
    await screen.findByRole("link", { name: "site1.example" });
    expect(screen.getByRole("region", { name: "저장" })).toBeInTheDocument();
  });

  it("카테고리가 없는 링크를 최근 추가한 링크로 한 장씩 보여 주고, 건너뛰면 다음 링크가 나온다", async () => {
    renderHome([link(1), link(2)]);
    expect(
      await screen.findByRole("link", { name: "site1.example" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: TRIAGE_HEADING }),
    ).toHaveTextContent("2개");
    await userEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    expect(
      screen.getByRole("link", { name: "site2.example" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: TRIAGE_HEADING }),
    ).toHaveTextContent("1개");
  });

  it.each([
    ["PC 저장 카드", false],
    ["모바일 시트", true],
  ])(
    "AC-13 %s: 링크를 저장하면 최근 추가한 링크가 바로 그 링크로 바뀐다(카테고리가 있어 뒤에 놓여도)",
    async (_, mobile) => {
      stubWidth(mobile);
      const items = [link(1), link(2)];
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
          const url = new URL(String(input), "http://local");
          if (
            url.pathname === "/api/categories" ||
            url.pathname === "/api/publications"
          )
            return json(200, { items: [] });
          if (url.pathname === "/api/bookmarks" && init.method === "POST") {
            const saved = { ...link(3), categoryId: "c-1" };
            items.push(saved);
            return json(201, saved);
          }
          if (url.searchParams.get("favorite"))
            return json(200, { items: [], nextCursor: null });
          return json(200, { items, nextCursor: null });
        }),
      );
      render(
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <Home />
        </QueryClientProvider>,
      );
      await screen.findByRole("link", { name: "site1.example" });
      if (mobile)
        await userEvent.click(
          screen.getByRole("button", { name: "링크 추가" }),
        );
      const form = mobile
        ? screen.getByRole("dialog", { name: "저장" })
        : screen.getByRole("region", { name: "저장" });
      await userEvent.type(
        within(form).getByLabelText("저장할 링크나 글"),
        "https://site3.example/page",
      );
      await userEvent.click(within(form).getByRole("button", { name: "저장" }));
      expect(
        await screen.findByRole("link", { name: "site3.example" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "site1.example" }),
      ).not.toBeInTheDocument();
    },
  );

  it("FEAT-009 AC-17: 미분류가 남아 있으면 '정리할 링크'로 미분류만 세고 먼저 보여 준다. 다 건너뛰면 '최근 추가한 링크'로 바뀌고 남은 링크를 센다", async () => {
    renderHome([{ ...link(3), categoryId: "c-1" }, link(2), link(1)]);
    const heading = await screen.findByRole("heading", { name: /정리할 링크/ });
    expect(heading).toHaveTextContent("2개");
    expect(
      screen.getByRole("link", { name: "site2.example" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    expect(
      screen.getByRole("heading", { name: /정리할 링크/ }),
    ).toHaveTextContent("1개");
    await userEvent.click(screen.getByRole("button", { name: "건너뛰기" }));

    expect(
      screen.queryByRole("heading", { name: /정리할 링크/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /최근 추가한 링크/ }),
    ).toHaveTextContent("1개");
    expect(
      screen.getByRole("link", { name: "site3.example" }),
    ).toBeInTheDocument();
  });

  it("모든 링크를 건너뛰면 최근 추가한 링크 섹션이 사라진다", async () => {
    renderHome([link(1)]);
    await userEvent.click(
      await screen.findByRole("button", { name: "건너뛰기" }),
    );
    expect(
      screen.queryByRole("heading", { name: TRIAGE_HEADING }),
    ).not.toBeInTheDocument();
  });

  it("다음 페이지가 남아 있으면 개수를 세지 않는다(일부로 세지 않음)", async () => {
    renderHome([link(1), link(2)], "next");
    await screen.findByRole("link", { name: "site1.example" });
    expect(
      screen.getByRole("heading", { name: TRIAGE_HEADING }),
    ).not.toHaveTextContent("개");
  });

  it("공유 중인 페이지가 없으면 공유용 링크 섹션을 그리지 않는다(FEAT-018 AC-18). 버킷이 0개면 '+ 첫 버킷 만들기' 타일만 (FEAT-016 AC-25)", async () => {
    renderHome([link(1)]);
    await screen.findByRole("link", { name: "site1.example" });
    expect(
      await screen.findByRole("button", { name: "+ 첫 버킷 만들기" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "버킷 전체 보기" }),
    ).toHaveAttribute("href", "/buckets");
    expect(
      screen.queryByRole("heading", { name: /공유용 링크/ }),
    ).not.toBeInTheDocument();
  });

  it("FEAT-018 AC-18: 공유 중인 페이지를 3개까지 보이고 개수는 전체 수, 전체 보기는 /publications", async () => {
    const page = (n: number) => ({
      id: `b${n}`,
      title: `공유 ${n}`,
      coverArt: null,
      itemCount: n,
      publication: {
        slug: `AAAAAAAAA${n}`,
        active: true,
        showNotes: false,
        publishedAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
      },
    });
    renderHome([link(1)], null, false, [], [], {
      publications: [1, 2, 3, 4].map(page),
    });
    const heading = await screen.findByRole("heading", {
      name: /공유용 링크/,
    });
    expect(heading).toHaveTextContent("4개");
    expect(
      screen.getByRole("link", { name: "공유용 링크 전체 보기" }),
    ).toHaveAttribute("href", "/publications");
    expect(screen.getByRole("link", { name: "공유 1" })).toHaveAttribute(
      "href",
      "/buckets/b1",
    );
    expect(screen.getByText("localhost:3000/p/AAAAAAAAA1")).toBeInTheDocument();
    expect(screen.queryByText("공유 4")).not.toBeInTheDocument();
  });

  it("FEAT-016 AC-25: 최근 업데이트 버킷 3개를 버킷 상세 링크로 보이고 '+ 새 버킷' 타일을 둔다. 개수는 전체 수", async () => {
    const bucket = (n: number) => ({
      id: `b${n}`,
      title: `버킷 ${n}`,
      description: n === 1 ? "설명 한 줄" : null,
      coverArt: null,
      itemCount: n,
      createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
      updatedAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    });
    renderHome([link(1)], null, false, [], [1, 2, 3, 4].map(bucket));
    expect(
      await screen.findByRole("link", { name: "버킷: 버킷 1" }),
    ).toHaveAttribute("href", "/buckets/b1");
    expect(screen.getByRole("link", { name: "버킷: 버킷 3" })).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "버킷: 버킷 4" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("설명 한 줄")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /버킷\s*4개/ })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "+ 새 버킷" }),
    ).toBeInTheDocument();
  });

  it("모바일: + 버튼으로 시트를 열고, 닫기·Esc로 닫는다. 시트가 열린 동안 저장 폼은 하나뿐이다", async () => {
    stubWidth(true);
    renderHome([link(1)]);
    await screen.findByRole("link", { name: "site1.example" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "링크 추가" }));
    const sheet = screen.getByRole("dialog", { name: "저장" });
    expect(screen.getAllByLabelText("저장할 링크나 글")).toHaveLength(1);
    expect(sheet).toContainElement(screen.getByLabelText("저장할 링크나 글"));
    expect(screen.getByLabelText("저장할 링크나 글")).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "링크 추가" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("사이드바 링크 추가(/?save=1): 모바일이면 시트를 연 채로 시작하고, PC는 맨 위 저장 카드 그대로다", async () => {
    stubWidth(true);
    const { unmount } = renderHome([link(1)], null, true);
    expect(
      await screen.findByRole("dialog", { name: "저장" }),
    ).toBeInTheDocument();
    unmount();
    stubWidth(false);
    renderHome([link(1)], null, true);
    await screen.findByRole("link", { name: "site1.example" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "저장" })).toBeInTheDocument();
  });

  it("처음 온 사용자(예시 화면)에게만 + 버튼 옆 안내를 보여 주고, 닫으면 다시 나오지 않는다", async () => {
    const first = renderHome([]);
    expect(
      await screen.findByText("여기서 첫 링크를 저장해 보세요"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "안내 닫기" }));
    expect(
      screen.queryByText("여기서 첫 링크를 저장해 보세요"),
    ).not.toBeInTheDocument();
    first.unmount();
    renderHome([]);
    await screen.findByText("저장한 링크는 여기서 하나씩 정리해요");
    expect(
      screen.queryByText("여기서 첫 링크를 저장해 보세요"),
    ).not.toBeInTheDocument();
  });

  it("링크가 있으면 안내를 보여 주지 않는다", async () => {
    renderHome([link(1)]);
    await screen.findByRole("link", { name: "site1.example" });
    expect(
      screen.queryByText("여기서 첫 링크를 저장해 보세요"),
    ).not.toBeInTheDocument();
  });

  it("썸네일이 있으면 그 이미지를 보여 준다", async () => {
    renderHome([
      {
        ...link(1),
        thumbnail: {
          status: "ready",
          url: "/api/files/thumbnails/t.jpg?exp=1&sig=s",
        },
      },
    ]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    expect(card.querySelector("img")?.getAttribute("src")).toMatch(
      /\/api\/files\/thumbnails\/t\.jpg/,
    );
  });

  it("보관 파일을 못 불러오면 링크 페이지의 원본 이미지로, 그것도 안 되면 썸네일 이미지 없이 회색 면으로 둔다 (FEAT-010 AC-11)", async () => {
    renderHome([
      {
        ...link(1),
        thumbnail: {
          status: "ready",
          url: "/api/files/thumbnails/t.jpg?exp=1&sig=s",
          sourceUrl: "https://i.ytimg.com/vi/x/hq.jpg",
        },
      },
    ]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    fireEvent.error(card.querySelector("img")!);
    const original = card.querySelector("img")!;
    expect(original.getAttribute("src")).toBe(
      "https://i.ytimg.com/vi/x/hq.jpg",
    );
    expect(original.getAttribute("referrerpolicy")).toBe("no-referrer");
    fireEvent.error(original);
    expect(thumbImg(card)).toBeUndefined();
    expect(card.innerHTML).not.toMatch(/bucket-art/);
  });
});

// 파비콘 타일 밖의 이미지 = 썸네일
function thumbImg(card: HTMLElement) {
  return Array.from(card.querySelectorAll("img")).find(
    (i) => !i.closest('[data-testid="favicon-tile"]'),
  );
}

describe("파비콘 (FEAT-010 AC-15)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("보여 줄 썸네일이 없으면 회색 면 위에 페이지 아이콘을, 못 불러오면 /favicon.ico를, 그것도 안 되면 아이콘 없이 보여 준다", async () => {
    renderHome([
      { ...link(1), faviconUrl: "https://cdn.site1.example/apple.png" },
    ]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    const tile = () => card.querySelector('[data-testid="favicon-tile"]');
    const icon = () => tile()?.querySelector("img");
    expect(icon()?.getAttribute("src")).toBe(
      "https://cdn.site1.example/apple.png",
    );
    expect(icon()?.getAttribute("referrerpolicy")).toBe("no-referrer");
    // 불러오기 전에는 보이지 않는다
    expect(tile()?.className).toContain("opacity-0");
    fireEvent.load(icon()!);
    await waitFor(() => expect(tile()?.className).toContain("opacity-100"));

    fireEvent.error(icon()!);
    expect(icon()?.getAttribute("src")).toBe(
      "https://site1.example/favicon.ico",
    );
    fireEvent.error(icon()!);
    expect(tile()).toBeNull();
    // 대체 그림은 없다(회색 면만)
    expect(thumbImg(card)).toBeUndefined();
  });

  it("썸네일이 보이면 파비콘을 올리지 않는다", async () => {
    renderHome([
      {
        ...link(1),
        faviconUrl: "https://cdn.site1.example/apple.png",
        thumbnail: {
          status: "ready",
          url: "/api/files/thumbnails/t.jpg?exp=1&sig=s",
        },
      },
    ]);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    expect(card.querySelector('[data-testid="favicon-tile"]')).toBeNull();
  });
});

describe("홈 미리보기", () => {
  it("샘플로 세 섹션과 카테고리 선택을 그리고, 저장하면 다음 카드로 넘어간다. 썸네일을 못 불러오면 회색 면으로 대신한다", async () => {
    render(<HomePreview />);
    expect(screen.getByRole("heading", { name: /버킷/ })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /공유용 링크/ }),
    ).toBeInTheDocument();
    // 세 섹션 모두 제목 줄 끝에 "전체 보기"(목록 화면 전에는 준비 중)
    // 최근 추가한 링크의 전체 보기는 내 링크(/links)로 간다(2026-11-21)
    expect(
      screen.getByRole("link", { name: /(정리할|최근 추가한) 링크 전체 보기/ }),
    ).toHaveAttribute("href", "/links");
    for (const section of ["버킷", "공유용 링크"]) {
      expect(
        screen.getByRole("link", { name: `${section} 전체 보기 (준비 중)` }),
      ).toHaveAttribute("aria-disabled", "true");
    }
    // 버킷 카드: 이름과 설명 한 줄, 링크 개수는 없다. 설명이 없는 버킷은 설명 줄을 그리지 않는다
    expect(screen.getByText("[미리보기] 개발 레퍼런스")).toBeInTheDocument();
    expect(
      screen.getByText("프레임워크 문서와 좋은 예제 모음"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/개 링크/)).not.toBeInTheDocument();
    const card = screen.getByRole("article", { name: "최근 추가한 링크" });
    const img = card.querySelector("img")!;
    fireEvent.error(img);
    expect(thumbImg(card)).toBeUndefined();
    await userEvent.click(
      screen.getByRole("button", { name: /카테고리 선택/ }),
    );
    await userEvent.click(screen.getByRole("option", { name: /개발/ }));
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(screen.getByText("[미리보기] 모션 가이드")).toBeInTheDocument();
  });
});

describe("버킷 기본 썸네일", () => {
  it("고른 썸네일이 없으면 중성 톤 8장 중 버킷 ID로 정한 그림을, 같은 ID면 늘 같은 그림을 쓴다", async () => {
    const { bucketArtFor, DEFAULT_BUCKET_ART, BUCKET_ART } =
      await import("@/shared/lib/bucket-art");
    const pool: string[] = DEFAULT_BUCKET_ART.map((k) => BUCKET_ART[k]);
    const a = bucketArtFor({ id: "bucket-abc" });
    expect(pool).toContain(a);
    expect(bucketArtFor({ id: "bucket-abc" })).toBe(a);
    expect(bucketArtFor({ id: "bucket-abc", art: "soft-coral" })).toBe(
      BUCKET_ART["soft-coral"],
    );
  });

  it("예시 버킷 3개는 서로 다른 그림이다", async () => {
    const { bucketArtFor } = await import("@/shared/lib/bucket-art");
    const { SAMPLE_BUCKETS } = await import("../lib/sample-data");
    expect(new Set(SAMPLE_BUCKETS.map(bucketArtFor)).size).toBe(3);
  });
});

// 2026-12-07 홈 정리 흐름 신뢰성: 링크마다 편집 상태 초기화·저장 실패 처리·다음 페이지·조회 상태
describe("홈 정리 흐름 상태", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const CATEGORIES: Category[] = [
    { id: "c-1", name: "디자인", bookmarkCount: 0, pinned: false },
    { id: "c-2", name: "여행", bookmarkCount: 0, pinned: false },
  ];

  async function pick(name: string) {
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    await userEvent.click(
      await within(card).findByRole("button", { name: /카테고리 선택/ }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "카테고리 고르기" })).getByRole(
        "option",
        { name: new RegExp(name) },
      ),
    );
    return card;
  }

  it("링크 A에서 고른 카테고리는 건너뛴 뒤 링크 B로 넘어가지 않는다", async () => {
    renderHome([link(1), link(2)], null, false, CATEGORIES);
    const card = await pick("여행");
    expect(within(card).getByRole("button", { name: "여행" })).toBeVisible();
    await userEvent.click(
      within(card).getByRole("button", { name: "건너뛰기" }),
    );

    const next = screen.getByRole("article", { name: "최근 추가한 링크" });
    expect(
      within(next).getByRole("link", { name: "site2.example" }),
    ).toBeInTheDocument();
    expect(
      within(next).getByRole("button", { name: "카테고리 선택" }),
    ).toBeInTheDocument();
    expect(
      within(next).queryByRole("button", { name: "여행" }),
    ).not.toBeInTheDocument();
  });

  it("저장이 실패하면 같은 링크에 남아 서버 문구를 보여 주고, 다시 저장해 성공하면 다음 링크로 넘어간다", async () => {
    const server: ServerOptions = { patchStatus: 500 };
    renderHome([link(1), link(2)], null, false, CATEGORIES, [], server);
    const card = await pick("여행");
    await userEvent.click(within(card).getByRole("button", { name: "저장" }));

    expect(await within(card).findByRole("alert")).toHaveTextContent(
      "서버 오류(테스트)",
    );
    expect(
      within(card).getByRole("link", { name: "site1.example" }),
    ).toBeInTheDocument();

    server.patchStatus = undefined;
    await userEvent.click(within(card).getByRole("button", { name: "저장" }));
    expect(
      await screen.findByRole("link", { name: "site2.example" }),
    ).toBeInTheDocument();
  });

  it("저장 요청 중에는 건너뛰기·저장을 다시 누를 수 없고, 끝나야 다음 링크로 넘어간다", async () => {
    let release = () => {};
    const server: ServerOptions = {
      patchGate: new Promise<void>((r) => (release = r)),
    };
    const { calls } = renderHome(
      [link(1), link(2)],
      null,
      false,
      CATEGORIES,
      [],
      server,
    );
    const card = await pick("여행");
    await userEvent.click(within(card).getByRole("button", { name: "저장" }));

    expect(
      within(card).getByRole("button", { name: "건너뛰기" }),
    ).toBeDisabled();
    expect(within(card).getByRole("button", { name: "저장" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(within(card).getByRole("button", { name: "저장" }));
    expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(1);
    expect(
      within(card).getByRole("link", { name: "site1.example" }),
    ).toBeInTheDocument();

    release();
    expect(
      await screen.findByRole("link", { name: "site2.example" }),
    ).toBeInTheDocument();
  });

  it("다 정리한 뒤 카테고리 변경이 실패하면 칩이 이전 카테고리로 돌아가고 문구를 보여 준다", async () => {
    renderHome(
      [{ ...link(1), categoryId: "c-2" }],
      null,
      false,
      CATEGORIES,
      [],
      { patchStatus: 500 },
    );
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    await waitFor(() =>
      expect(within(card).getByText("여행")).toBeInTheDocument(),
    );
    await userEvent.click(
      within(card).getByRole("button", { name: "site1.example 더 보기" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "카테고리 변경" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog", { name: "카테고리 고르기" })).getByRole(
        "option",
        { name: /디자인/ },
      ),
    );
    expect(await within(card).findByRole("alert")).toHaveTextContent(
      "서버 오류(테스트)",
    );
    expect(within(card).getByText("여행")).toBeInTheDocument();
    expect(within(card).queryByText("디자인")).not.toBeInTheDocument();
  });

  it("남은 링크가 적어지면 다음 페이지를 받아 이어서 보여 준다", async () => {
    const { calls } = renderHome(
      [link(1), link(2), link(3)],
      "p2",
      false,
      [],
      [],
      { pages: { p2: { items: [link(4)], nextCursor: null } } },
    );
    await screen.findByRole("link", { name: "site1.example" });
    for (const n of [1, 2, 3]) {
      await screen.findByRole("link", { name: `site${n}.example` });
      await userEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    }
    expect(
      await screen.findByRole("link", { name: "site4.example" }),
    ).toBeInTheDocument();
    // 다음 페이지는 한 번만 요청한다
    expect(
      calls.filter((c) => c.method === "GET" && c.path === "/api/bookmarks"),
    ).toHaveLength(3); // 첫 페이지 · 다음 페이지 · 즐겨찾기
  });

  it("다음 페이지를 받지 못하면 섹션을 숨기지 않고 문구와 [다시 시도]를 보여 준다", async () => {
    const server: ServerOptions = { pages: { p2: "fail" } };
    renderHome([link(1)], "p2", false, [], [], server);
    await userEvent.click(
      await screen.findByRole("button", { name: "건너뛰기" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "서버 오류(테스트)",
    );
    expect(
      screen.getByRole("heading", { name: TRIAGE_HEADING }),
    ).toBeInTheDocument();

    server.pages = { p2: { items: [link(2)], nextCursor: null } };
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(
      await screen.findByRole("link", { name: "site2.example" }),
    ).toBeInTheDocument();
  });

  it("링크 목록 조회가 실패하면 예시 대신 문구와 [다시 시도]를 보여 준다", async () => {
    const server: ServerOptions = { failLinks: true };
    renderHome([link(1)], null, false, [], [], server);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "서버 오류(테스트)",
    );
    expect(
      screen.getByRole("heading", { name: TRIAGE_HEADING }),
    ).not.toHaveTextContent("예시");

    server.failLinks = false;
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(
      await screen.findByRole("link", { name: "site1.example" }),
    ).toBeInTheDocument();
  });

  it("카테고리 조회가 실패하면 [카테고리 만들기] 대신 문구와 [다시 시도]를 보여 주고 저장을 막는다", async () => {
    const server: ServerOptions = { failCategories: true };
    renderHome([link(1)], null, false, CATEGORIES, [], server);
    const card = await screen.findByRole("article", {
      name: "최근 추가한 링크",
    });
    expect(await within(card).findByRole("alert")).toHaveTextContent(
      "카테고리를 불러오지 못했어요.",
    );
    expect(
      within(card).queryByRole("button", { name: /카테고리 만들기/ }),
    ).not.toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "저장" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    server.failCategories = false;
    await userEvent.click(
      within(card).getByRole("button", { name: "다시 시도" }),
    );
    expect(
      await within(card).findByRole("button", { name: "카테고리 선택" }),
    ).toBeInTheDocument();
  });
});
