import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/shared/ui/Toast";
import { SaveBookmarkForm } from "./SaveBookmarkForm";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

const SAVED = {
  id: "id-1",
  url: "https://example.com/1",
  normalizedUrl: "https://example.com/1",
  kind: "link",
  bodyPreview: null,
  bodyLength: null,
  createdAt: new Date().toISOString(),
  deletedAt: null,
  title: null,
  displayTitle: "https://example.com/1",
  tags: [],
  buckets: [],
  thumbnail: { status: "pending", url: null },
};

function setup(post: () => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = new URL(String(input), "http://local");
      if (
        (init.method ?? "GET") === "POST" &&
        url.pathname === "/api/bookmarks"
      )
        return post();
      return json(200, { items: [], nextCursor: null });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <SaveBookmarkForm />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

async function saveUrl(value: string) {
  await userEvent.type(screen.getByLabelText("저장할 링크나 글"), value);
  await userEvent.click(screen.getByRole("button", { name: "저장" }));
}

describe("링크 저장 토스트 (2026-12-04)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("새로 저장하면(201) '링크를 저장했어요.'", async () => {
    setup(() => json(201, SAVED));
    await saveUrl("https://example.com/1");
    expect(
      (await screen.findAllByText("링크를 저장했어요.")).length,
    ).toBeGreaterThan(0);
  });

  it("이미 있던 링크면(200) '이미 저장한 링크예요.'", async () => {
    setup(() => json(200, SAVED));
    await saveUrl("https://example.com/1");
    expect(
      (await screen.findAllByText("이미 저장한 링크예요.")).length,
    ).toBeGreaterThan(0);
  });

  it("실패하면 서버 문구를 토스트로도 보여 준다(칸 아래 문구는 그대로)", async () => {
    setup(() =>
      json(400, {
        code: "INVALID_URL",
        message: "올바른 링크 주소가 아니에요.",
        requestId: "r",
      }),
    );
    await saveUrl("nope");
    // 칸 아래 문구 1 + 토스트(본문·스크린 리더 알림) 이상
    expect(
      (await screen.findAllByText("올바른 링크 주소가 아니에요.")).length,
    ).toBeGreaterThan(1);
  });
});
