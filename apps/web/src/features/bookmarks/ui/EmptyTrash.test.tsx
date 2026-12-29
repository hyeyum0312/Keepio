import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/shared/ui/Toast";
import { EmptyTrashButton } from "./EmptyTrashButton";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

const TRASHED = {
  id: "id-1",
  url: "https://example.com/1",
  normalizedUrl: "https://example.com/1",
  kind: "link",
  bodyPreview: null,
  bodyLength: null,
  createdAt: new Date().toISOString(),
  deletedAt: new Date().toISOString(),
  title: null,
  displayTitle: "https://example.com/1",
  tags: [],
  buckets: [],
  thumbnail: { status: "failed", url: null },
};

// 휴지통 목록(GET)과 비우기(DELETE /api/bookmarks/trash)만 흉내 낸다
function setup({
  items,
  empty = () => json(200, { deletedCount: items.length }),
}: {
  items: unknown[];
  empty?: () => Response;
}) {
  let trash = items;
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = new URL(String(input), "http://local");
      if (init.method === "DELETE" && url.pathname === "/api/bookmarks/trash") {
        const res = empty();
        if (res.status === 200) trash = [];
        return res;
      }
      return json(200, { items: trash, nextCursor: null });
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <EmptyTrashButton />
      </ToastProvider>
    </QueryClientProvider>,
  );
  const deletes = () =>
    fetchMock.mock.calls.filter(([, init]) => init?.method === "DELETE");
  return { deletes };
}

const button = () => screen.getByRole("button", { name: "휴지통 비우기" });

describe("휴지통 비우기 (FEAT-002 AC-15)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("휴지통이 비어 있으면 버튼이 비활성", async () => {
    setup({ items: [] });
    await waitFor(() => expect(button()).toBeDisabled());
  });

  it("확인 모달에서 [휴지통 비우기]를 누르면 영구 삭제하고 토스트, 다시 비활성", async () => {
    const { deletes } = setup({ items: [TRASHED] });
    await waitFor(() => expect(button()).toBeEnabled());

    await userEvent.click(button());
    const dialog = screen.getByRole("dialog", { name: "휴지통을 비울까요?" });
    expect(
      within(dialog).getByText(
        "휴지통의 링크를 모두 영구 삭제해요. 되돌릴 수 없어요.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "휴지통 비우기" }),
    );

    expect(
      (await screen.findAllByText("휴지통을 비웠어요.")).length,
    ).toBeGreaterThan(0);
    expect(deletes()).toHaveLength(1);
    await waitFor(() => expect(button()).toBeDisabled());
  });

  it("[취소]면 지우지 않는다", async () => {
    const { deletes } = setup({ items: [TRASHED] });
    await waitFor(() => expect(button()).toBeEnabled());

    await userEvent.click(button());
    await userEvent.click(screen.getByRole("button", { name: "취소" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deletes()).toHaveLength(0);
  });

  it("실패하면 서버 문구를 토스트로 보여 준다", async () => {
    setup({
      items: [TRASHED],
      empty: () =>
        json(500, {
          code: "INTERNAL",
          message: "잠시 후 다시 시도해 주세요.",
          requestId: "r",
        }),
    });
    await waitFor(() => expect(button()).toBeEnabled());

    await userEvent.click(button());
    const dialog = screen.getByRole("dialog", { name: "휴지통을 비울까요?" });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "휴지통 비우기" }),
    );

    expect(
      (await screen.findAllByText("잠시 후 다시 시도해 주세요.")).length,
    ).toBeGreaterThan(0);
    expect(button()).toBeEnabled();
  });
});
