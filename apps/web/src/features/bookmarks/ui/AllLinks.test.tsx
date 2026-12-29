import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AllLinks } from "./AllLinks";

function item(n: number) {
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
    tags: [{ id: `t-${n}`, name: "모션" }],
    buckets: [],
    thumbnail: { status: "failed", url: null },
  };
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

function setup(items = [item(2), item(1)]) {
  const bodies: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      if (method === "GET" && String(input).includes("/api/categories"))
        return json(200, { items: [], totalCount: 2, uncategorizedCount: 2 });
      if (method === "GET") return json(200, { items, nextCursor: null });
      bodies.push(JSON.parse(String(init.body)));
      return json(201, item(3));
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
  return { bodies };
}

describe("내 링크 화면 (LINK-01 시안, FEAT-009 후속)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("저장 카드는 접혀 있다가 [+ 링크 저장]을 누르면 펼쳐지고(링크 칸에 커서), Esc·✕로 닫으면 버튼으로 포커스가 돌아간다", async () => {
    setup();
    const add = screen.getByRole("button", { name: "링크 저장" });
    expect(add).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("저장할 링크나 글")).not.toBeInTheDocument();

    await userEvent.click(add);
    expect(screen.getByLabelText("저장할 링크나 글")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByLabelText("저장할 링크나 글")).not.toBeInTheDocument();
    expect(add).toHaveFocus();

    await userEvent.click(add);
    await userEvent.click(screen.getByRole("button", { name: "저장 닫기" }));
    expect(screen.queryByLabelText("저장할 링크나 글")).not.toBeInTheDocument();
  });

  it("전체 목록이 비면 첫 저장 안내를 보여 주고 버튼으로 저장 카드를 연다", async () => {
    setup([]);
    expect(
      await screen.findByText("아직 저장한 링크가 없어요"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "보기 방식" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "이 화면의 링크 모두 선택" }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "첫 링크 저장하기" }),
    );
    expect(screen.getByLabelText("저장할 링크나 글")).toHaveFocus();
  });

  it("화면에 링크를 붙여 넣으면(입력칸 밖) 그 주소가 채워진 저장 카드가 열린다. 링크가 아니면 열지 않는다", async () => {
    setup();
    await screen.findByRole("link", { name: "레퍼런스 2" });
    document.body.focus();
    await userEvent.paste("그냥 글자");
    expect(screen.queryByLabelText("저장할 링크나 글")).not.toBeInTheDocument();
    await userEvent.paste("https://example.com/pasted");
    expect(screen.getByLabelText("저장할 링크나 글")).toHaveValue(
      "https://example.com/pasted",
    );
  });

  it("저장하면 카드가 접힌다", async () => {
    const { bodies } = setup();
    await userEvent.click(screen.getByRole("button", { name: "링크 저장" }));
    await userEvent.type(
      screen.getByLabelText("저장할 링크나 글"),
      "https://example.com/9",
    );
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    await vi.waitFor(() =>
      expect(bodies[0]).toEqual({ url: "https://example.com/9" }),
    );
    await vi.waitFor(() =>
      expect(
        screen.queryByLabelText("저장할 링크나 글"),
      ).not.toBeInTheDocument(),
    );
  });

  it("제목·태그는 접혀 있다가 펼치면 보이고, 다시 접어도 입력한 값은 함께 저장된다", async () => {
    const { bodies } = setup();
    await userEvent.click(screen.getByRole("button", { name: "링크 저장" }));
    const toggle = screen.getByRole("switch", {
      name: "추가 정보 입력하기 (선택)",
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(screen.getByLabelText("제목 (선택)")).not.toBeVisible();

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await userEvent.type(screen.getByLabelText("제목 (선택)"), "랜딩");
    await userEvent.click(toggle);

    await userEvent.type(
      screen.getByLabelText("저장할 링크나 글"),
      "https://example.com/3",
    );
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    await vi.waitFor(() =>
      expect(bodies[0]).toEqual({
        url: "https://example.com/3",
        title: "랜딩",
      }),
    );
  });

  it("목록형이 기본이고 카드형으로 바꿀 수 있다. 어느 쪽이든 제목·도메인·태그를 보여 준다", async () => {
    setup();
    await screen.findByRole("link", { name: "레퍼런스 2" });
    const group = screen.getByRole("group", { name: "보기 방식" });
    const list = within(group).getByRole("button", { name: "목록으로 보기" });
    const grid = within(group).getByRole("button", { name: "카드로 보기" });
    expect(list).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(grid);
    expect(grid).toHaveAttribute("aria-pressed", "true");
    expect(list).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("link", { name: "레퍼런스 2" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("example.com")).toHaveLength(2);
    expect(screen.getAllByText("#모션")).toHaveLength(2);
  });

  it("⋯ 메뉴는 Esc로 닫히고 버튼으로 포커스가 돌아온다", async () => {
    setup();
    const more = await screen.findByRole("button", {
      name: "더보기: 레퍼런스 2",
    });
    await userEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "수정" })).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(more).toHaveFocus();
  });
});
