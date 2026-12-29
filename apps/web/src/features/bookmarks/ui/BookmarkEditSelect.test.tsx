import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AllLinks } from "./AllLinks";
import { BookmarkList } from "./BookmarkList";

type Item = ReturnType<typeof item>;

function item(n: number, extra: Partial<Record<string, unknown>> = {}) {
  return {
    id: `id-${n}`,
    url: `https://example.com/${n}`,
    normalizedUrl: `https://example.com/${n}`,
    kind: "link",
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    deletedAt: null,
    title: `레퍼런스 ${n}`,
    displayTitle: `레퍼런스 ${n}`,
    titleSource: "user",
    categoryId: null,
    tags: [{ id: `t-${n}`, name: "모션" }],
    buckets: [],
    thumbnail: { status: "failed", url: null, sourceUrl: null },
    faviconUrl: null,
    ...extra,
  };
}

function json(status: number, body: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
  });
}

// 서버 흉내: 목록은 items, PATCH·DELETE는 handler로
function setup(
  items: Item[],
  handler: (
    method: string,
    path: string,
    body: unknown,
  ) => Response | null = () => null,
  ui: React.ReactNode = <AllLinks />,
) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const path = new URL(String(input), "http://local").pathname;
      calls.push(`${method} ${path}`);
      const body =
        typeof init.body === "string" ? JSON.parse(init.body) : undefined;
      const handled = handler(method, path, body);
      if (handled) return handled;
      if (path === "/api/categories") {
        return json(200, {
          items: [
            { id: "c-1", name: "디자인", bookmarkCount: 0, pinned: false },
          ],
          totalCount: items.length,
          uncategorizedCount: items.length,
        });
      }
      return json(200, { items, nextCursor: null });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return { calls };
}

async function openEdit(name: string) {
  await userEvent.click(
    await screen.findByRole("button", { name: `더보기: ${name}` }),
  );
  await userEvent.click(screen.getByRole("menuitem", { name: "수정" }));
  const dialog = await screen.findByRole("dialog", { name: "링크 수정" });
  return {
    dialog,
    title: within(dialog).getByRole("textbox", { name: "제목" }),
  };
}

describe("LINK-03 수정 모달 (FEAT-011 2026-12-01 후속)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("⋯ 수정 → 모달(제목 칸에 포커스), 제목을 바꾸고 [저장]하면 바뀐 항목만 PATCH하고 닫는다. 주소 ?edit=도 따라간다", async () => {
    let sent: unknown;
    const { calls } = setup([item(1)], (method, _path, body) => {
      if (method !== "PATCH") return null;
      sent = body;
      return json(200, item(1, { title: "새 제목", displayTitle: "새 제목" }));
    });
    const { dialog, title } = await openEdit("레퍼런스 1");
    expect(title).toHaveValue("레퍼런스 1");
    expect(title).toHaveFocus();
    expect(window.location.search).toBe("?edit=id-1");
    // 모달에는 삭제가 없다(⋯ 메뉴에만)
    expect(
      within(dialog).queryByRole("button", { name: "삭제" }),
    ).not.toBeInTheDocument();

    await userEvent.clear(title);
    await userEvent.type(title, "새 제목");
    expect(within(dialog).getByText("4/500")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "저장" }));

    await waitFor(() => expect(calls).toContain("PATCH /api/bookmarks/id-1"));
    expect(sent).toEqual({ title: "새 제목" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(window.location.search).toBe("");
    await waitFor(() =>
      expect(
        calls.filter((c) => c === "GET /api/bookmarks").length,
      ).toBeGreaterThanOrEqual(2),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "더보기: 레퍼런스 1" }),
      ).toHaveFocus(),
    );
  });

  it("바뀐 게 없으면 Esc·[취소]·[저장] 모두 요청 없이 닫고, 비우고 저장하면 title: null", async () => {
    let sent: unknown;
    const { calls } = setup([item(1)], (method, _p, body) => {
      if (method !== "PATCH") return null;
      sent = body;
      return json(200, item(1));
    });
    await openEdit("레퍼런스 1");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    let { dialog } = await openEdit("레퍼런스 1");
    await userEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    ({ dialog } = await openEdit("레퍼런스 1"));
    await userEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls.some((c) => c.startsWith("PATCH"))).toBe(false);

    const opened = await openEdit("레퍼런스 1");
    await userEvent.clear(opened.title);
    await userEvent.type(opened.title, "{Enter}");
    await waitFor(() => expect(sent).toEqual({ title: null }));
  });

  it("바뀐 게 있으면 Esc·[취소]는 버릴지 묻고, [계속 수정]이면 그대로, [버리기]면 저장하지 않고 닫는다", async () => {
    const { calls } = setup([item(1)]);
    const { dialog, title } = await openEdit("레퍼런스 1");
    await userEvent.type(title, "!");

    await userEvent.keyboard("{Escape}");
    const confirm = screen.getByRole("alertdialog", {
      name: "변경 내용을 버릴까요?",
    });
    expect(
      within(confirm).getByRole("button", { name: "계속 수정" }),
    ).toHaveFocus();
    await userEvent.click(
      within(confirm).getByRole("button", { name: "계속 수정" }),
    );
    expect(title).toHaveValue("레퍼런스 1!");

    await userEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    await userEvent.click(screen.getByRole("button", { name: "버리기" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls.some((c) => c.startsWith("PATCH"))).toBe(false);
  });

  it("서버가 거부하면 모달을 연 채로 서버 문구를 보여 준다. 500자를 넘으면 [저장]을 막는다", async () => {
    setup([item(1)], (method) =>
      method === "PATCH"
        ? json(422, {
            code: "BOOKMARK_TAG_LIMIT",
            message: "링크 하나에 태그는 10개까지 달 수 있어요.",
            requestId: "r",
          })
        : null,
    );
    const { dialog, title } = await openEdit("레퍼런스 1");
    await userEvent.type(title, "x{Enter}");
    expect(
      await within(dialog).findByText(
        "링크 하나에 태그는 10개까지 달 수 있어요.",
      ),
    ).toBeInTheDocument();

    await userEvent.clear(title);
    await userEvent.click(title);
    await userEvent.paste("가".repeat(501));
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(within(dialog).getByText("501/500")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "저장" })).toBeDisabled();
  });

  it("태그를 빼고 더하면 태그 목록만 보낸다(입력 중인 글자도 태그로)", async () => {
    let sent: unknown;
    setup([item(1)], (method, _p, body) => {
      if (method !== "PATCH") return null;
      sent = body;
      return json(200, item(1));
    });
    const { dialog } = await openEdit("레퍼런스 1");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "태그 모션 삭제" }),
    );
    await userEvent.type(
      within(dialog).getByRole("textbox", { name: "태그" }),
      "랜딩",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    await waitFor(() => expect(sent).toEqual({ tags: ["랜딩"] }));
  });

  it("AC-04: 사이트 이름으로 보이는 링크는 '제목 넣기', 누르면 제목이 빈 모달", async () => {
    setup([
      item(1, {
        title: null,
        displayTitle: "쿠팡 상품",
        titleSource: "site",
      }),
      item(2),
    ]);
    await userEvent.click(
      await screen.findByRole("button", { name: "제목 넣기: 쿠팡 상품" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "링크 수정" });
    expect(within(dialog).getByRole("textbox", { name: "제목" })).toHaveValue(
      "",
    );
    expect(
      screen.queryByRole("button", { name: "제목 넣기: 레퍼런스 2" }),
    ).not.toBeInTheDocument();
  });

  it("주소에 ?edit=<id>가 있으면 목록을 받은 뒤 그 링크의 모달을 연다. 없는 id면 열지 않는다", async () => {
    window.history.replaceState(null, "", "/links?edit=id-2");
    setup([item(1), item(2)]);
    const dialog = await screen.findByRole("dialog", { name: "링크 수정" });
    expect(within(dialog).getByRole("textbox", { name: "제목" })).toHaveValue(
      "레퍼런스 2",
    );
    await userEvent.keyboard("{Escape}");

    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/links?edit=nope");
    setup([item(1)]);
    await screen.findAllByRole("button", { name: "더보기: 레퍼런스 1" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("FEAT-011 여러 개 선택", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("AC-06: 링크가 0개면 모두 선택 체크박스와 모바일 선택 버튼을 그리지 않는다", async () => {
    setup([]);
    expect(
      await screen.findByText("아직 저장한 링크가 없어요"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "이 화면의 링크 모두 선택" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "선택" }),
    ).not.toBeInTheDocument();
  });

  it("AC-06·08: 썸네일 체크박스로 고르면 작업 막대가 나오고, 모두 선택은 중간 상태를 보여 준다. ✕로 푼다", async () => {
    setup([item(1), item(2), item(3)]);
    const first = await screen.findByRole("checkbox", {
      name: "선택: 레퍼런스 1",
    });
    expect(screen.queryAllByRole("toolbar")).toHaveLength(0);

    await userEvent.click(first);
    expect(first).toBeChecked();
    const bars = screen.getAllByRole("toolbar", { name: "선택한 링크 작업" });
    expect(within(bars[0]).getByText("1개 선택")).toBeInTheDocument();
    expect(
      within(bars[0]).getByRole("button", { name: /^버킷에 추가/ }),
    ).toHaveAttribute("aria-disabled", "true");
    const all = screen.getByRole("checkbox", {
      name: "이 화면의 링크 모두 선택",
    }) as HTMLInputElement;
    expect(all.indeterminate).toBe(true);

    await userEvent.click(all);
    expect(
      screen.getByRole("checkbox", { name: "선택: 레퍼런스 3" }),
    ).toBeChecked();
    expect(all.indeterminate).toBe(false);

    await userEvent.click(
      within(bars[0]).getByRole("button", { name: "선택 해제" }),
    );
    expect(first).not.toBeChecked();
    expect(screen.queryAllByRole("toolbar")).toHaveLength(0);
  });

  it("AC-09: 고른 링크를 휴지통으로 옮기고, 실패한 것은 고른 채로 남긴다", async () => {
    const { calls } = setup([item(1), item(2), item(3)], (method, path) => {
      if (method !== "DELETE") return null;
      return path.endsWith("id-2")
        ? json(500, { code: "INTERNAL", message: "x", requestId: "r" })
        : json(204, undefined);
    });
    for (const n of [1, 2, 3]) {
      await userEvent.click(
        await screen.findByRole("checkbox", { name: `선택: 레퍼런스 ${n}` }),
      );
    }
    const [pcBar] = screen.getAllByRole("toolbar");
    await userEvent.click(within(pcBar).getByRole("button", { name: "삭제" }));
    expect(
      screen.getByRole("dialog", { name: "3개 링크를 삭제할까요?" }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(
        screen.getByRole("dialog", { name: "3개 링크를 삭제할까요?" }),
      ).getByRole("button", { name: "삭제" }),
    );

    expect(
      await screen.findByText(
        "2개를 휴지통으로 옮겼어요. 1개는 옮기지 못했어요. 다시 시도해 주세요.",
      ),
    ).toBeInTheDocument();
    expect(calls.filter((c) => c.startsWith("DELETE")).sort()).toEqual([
      "DELETE /api/bookmarks/id-1",
      "DELETE /api/bookmarks/id-2",
      "DELETE /api/bookmarks/id-3",
    ]);
    expect(
      screen.getByRole("checkbox", { name: "선택: 레퍼런스 2" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "선택: 레퍼런스 1" }),
    ).not.toBeChecked();
  });

  it("AC-10: 보기를 바꿔도 고른 링크는 유지되고, Esc로 선택을 푼다", async () => {
    setup([item(1), item(2)]);
    await userEvent.click(
      await screen.findByRole("checkbox", { name: "선택: 레퍼런스 2" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "카드로 보기" }));
    expect(
      screen.getByRole("checkbox", { name: "선택: 레퍼런스 2" }),
    ).toBeChecked();
    await userEvent.keyboard("{Escape}");
    expect(
      screen.getByRole("checkbox", { name: "선택: 레퍼런스 2" }),
    ).not.toBeChecked();
  });

  it("AC-07: 모바일 '선택'을 누르면 선택 모드(N개 선택 · 완료), 완료로 나간다", async () => {
    setup([item(1)]);
    await userEvent.click(await screen.findByRole("button", { name: "선택" }));
    const heading = screen.getByRole("heading", { level: 2, name: /선택/ });
    expect(heading).toHaveTextContent("0개 선택");
    expect(screen.getAllByRole("toolbar")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "완료" }));
    expect(heading).not.toHaveTextContent("개 선택");
    expect(screen.queryAllByRole("toolbar")).toHaveLength(0);
  });

  it("AC-10: 휴지통에는 체크박스·수정(⋯ 메뉴)이 없다", async () => {
    setup(
      [item(1, { deletedAt: "2026-11-21T00:00:00.000Z" })],
      () => null,
      <BookmarkList status="deleted" />,
    );
    await screen.findByRole("button", { name: "복구: 레퍼런스 1" });
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /더보기/ }),
    ).not.toBeInTheDocument();
  });
});
