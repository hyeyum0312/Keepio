import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/shared/ui/Toast";
import { BookmarkList } from "./BookmarkList";
import { SaveBookmarkForm } from "./SaveBookmarkForm";

function entry(id: string, over: object = {}) {
  return {
    id,
    kind: "link",
    url: null,
    normalizedUrl: null,
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date().toISOString(),
    deletedAt: null,
    title: null,
    displayTitle: id,
    titleSource: "user",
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

const MEMO = entry("memo-1", {
  kind: "memo",
  displayTitle: "회의 정리",
  titleSource: "body",
  bodyPreview: "회의 정리\n앞부분",
  bodyLength: 1234,
});
const IMAGE = entry("image-1", {
  kind: "image",
  displayTitle: "캡처.png",
  thumbnail: { status: "ready", url: "/files/a.png", sourceUrl: null },
});

type Call = { method: string; path: string; body: unknown };

function json(status: number, body: unknown) {
  return new Response(status === 204 ? null : JSON.stringify(body), { status });
}

function setup(
  ui: React.ReactNode,
  { items = [] as object[], uploadStatus = 200 } = {},
) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = new URL(String(input), "http://local");
      const method = init.method ?? "GET";
      const body =
        typeof init.body === "string"
          ? (JSON.parse(init.body) as unknown)
          : init.body;
      if (method !== "GET") calls.push({ method, path: url.pathname, body });
      if (method === "POST") return json(201, entry("new"));
      if (method === "PUT")
        return uploadStatus === 200
          ? json(200, IMAGE)
          : json(uploadStatus, {
              code: "UNSUPPORTED_IMAGE",
              message: "올리지 못했어요.",
            });
      if (method === "DELETE") return json(204, null);
      if (method === "PATCH") return json(200, MEMO);
      if (url.pathname === "/api/bookmarks/memo-1")
        return json(200, { ...MEMO, body: "회의 정리\n앞부분과 뒷부분 전체" });
      if (url.pathname === "/api/categories")
        return json(200, {
          items: [],
          totalCount: 0,
          uncategorizedCount: 0,
          favoriteCount: 0,
        });
      return json(200, { items, nextCursor: null });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
  return calls;
}

const field = () => screen.getByLabelText("저장할 링크나 글");
const saveButton = () => screen.getByRole("button", { name: "저장" });
const png = (name = "캡처.png") =>
  new File(["png"], name, { type: "image/png" });

function pasteFile(target: HTMLElement, file: File, text = "") {
  const event = createEvent.paste(target);
  Object.defineProperty(event, "clipboardData", {
    value: { files: [file], getData: () => text },
  });
  fireEvent(target, event);
  return event;
}

describe("저장 칸 하나로 (FEAT-014, SAVE-01)", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("AC-01·05: 넣은 것에 따라 종류를 알려 주고, 비어 있으면 [저장]을 누를 수 없다", async () => {
    setup(<SaveBookmarkForm />);
    expect(saveButton()).toBeDisabled();
    await userEvent.type(field(), "https://a.com");
    expect(screen.getByText(/링크로 저장/)).toBeInTheDocument();
    expect(saveButton()).toBeEnabled();
    await userEvent.type(field(), " 읽기");
    expect(screen.getByText(/메모로 저장/)).toBeInTheDocument();
    await userEvent.clear(field());
    await userEvent.type(field(), "   ");
    expect(saveButton()).toBeDisabled();
  });

  it("AC-02: 주소에서 Enter를 누르면 앞뒤 공백을 뺀 링크로 저장한다", async () => {
    const calls = setup(<SaveBookmarkForm />);
    await userEvent.type(field(), " https://a.com {Enter}");
    await waitFor(() =>
      expect(calls).toEqual([
        {
          method: "POST",
          path: "/api/bookmarks",
          body: { url: "https://a.com" },
        },
      ]),
    );
  });

  it("AC-03·06: 메모는 Enter가 줄바꿈이고 Ctrl+Enter로 저장한 뒤 칸을 비운다", async () => {
    const calls = setup(<SaveBookmarkForm />);
    await userEvent.type(field(), "첫 줄{Enter}둘째 줄");
    expect(calls).toHaveLength(0);
    expect(field()).toHaveValue("첫 줄\n둘째 줄");
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() => expect(field()).toHaveValue(""));
    expect(calls[0].body).toEqual({ kind: "memo", body: "첫 줄\n둘째 줄" });
    expect(
      (await screen.findAllByText("메모를 저장했어요.")).length,
    ).toBeGreaterThan(0);
  });

  it("AC-03: 20,000자를 넘으면 알리고 저장을 막는다", () => {
    setup(<SaveBookmarkForm />);
    fireEvent.change(field(), { target: { value: "가".repeat(20_001) } });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "메모는 20,000자까지 저장할 수 있어요.",
    );
    expect(saveButton()).toBeDisabled();
  });

  it("AC-04: 이미지를 붙여 넣으면 미리보기로 바뀌고, 저장하면 항목을 만든 뒤 파일을 올린다", async () => {
    const calls = setup(<SaveBookmarkForm />);
    pasteFile(field(), png());
    expect(screen.getByAltText("저장할 이미지 미리보기")).toBeInTheDocument();
    expect(screen.queryByLabelText("저장할 링크나 글")).not.toBeInTheDocument();
    await userEvent.click(saveButton());
    await waitFor(() => expect(field()).toHaveValue(""));
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      "POST /api/bookmarks",
      "PUT /api/bookmarks/new/thumbnail",
    ]);
    expect(calls[0].body).toEqual({ kind: "image", title: "캡처.png" });
  });

  it("AC-04: 올리지 못하면 만든 항목을 지우고, 이미지는 다시 저장할 수 있게 남긴다", async () => {
    const calls = setup(<SaveBookmarkForm />, { uploadStatus: 400 });
    // 붙여 넣은 캡처 이름(image.png)은 제목으로 쓰지 않는다
    pasteFile(field(), png("image.png"));
    await userEvent.click(saveButton());
    expect(
      (await screen.findAllByText("올리지 못했어요.")).length,
    ).toBeGreaterThan(0);
    expect(calls[0].body).toEqual({ kind: "image" });
    expect(calls.at(-1)).toMatchObject({
      method: "DELETE",
      path: "/api/bookmarks/new",
    });
    expect(screen.getByAltText("저장할 이미지 미리보기")).toBeInTheDocument();
  });

  it("AC-04: 끌어 놓을 수 있고, ✕로 빼면 글 칸이 돌아온다. 지원하지 않는 파일은 알린다", async () => {
    setup(<SaveBookmarkForm />);
    const drop = (file: File) =>
      fireEvent.drop(field(), {
        dataTransfer: { types: ["Files"], files: [file] },
      });
    drop(new File(["x"], "a.pdf", { type: "application/pdf" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "JPG·PNG·WEBP·GIF 이미지만 올릴 수 있어요.",
    );
    drop(png());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "이미지 빼기" }));
    expect(field()).toBeInTheDocument();
  });

  it("AC-01: 글과 그림을 함께 복사한 것(표 등)은 글로 받는다", () => {
    setup(<SaveBookmarkForm />);
    const event = pasteFile(field(), png(), "표 내용");
    expect(event.defaultPrevented).toBe(false);
    expect(field()).toBeInTheDocument();
  });

  it("AC-07: 메모는 본문 앞부분과 글자 수, 이미지는 '직접 올림'을 보여 주고 공유 메뉴가 없다", async () => {
    setup(<BookmarkList status="active" />, { items: [MEMO, IMAGE] });
    const [memo, image] = await screen.findAllByRole("listitem");
    expect(within(memo).getByTestId("memo-thumb")).toHaveTextContent("앞부분");
    expect(within(memo).getByText("메모 · 1,234자")).toBeInTheDocument();
    expect(within(image).getByText("이미지 · 직접 올림")).toBeInTheDocument();
    expect(within(memo).queryByRole("link")).not.toBeInTheDocument();
    await userEvent.click(
      within(memo).getByRole("button", { name: "더보기: 회의 정리" }),
    );
    expect(
      screen.queryByRole("menuitem", { name: "공유" }),
    ).not.toBeInTheDocument();
  });

  it("AC-08: 메모 제목을 누르면 본문 전체를 받아 고치고, 바뀐 본문만 보낸다", async () => {
    const calls = setup(<BookmarkList status="active" />, { items: [MEMO] });
    await userEvent.click(
      await screen.findByRole("button", { name: "회의 정리" }),
    );
    const dialog = screen.getByRole("dialog", { name: "메모 수정" });
    const body = within(dialog).getByLabelText("본문");
    expect(body).toHaveFocus();
    await waitFor(() =>
      expect(body).toHaveValue("회의 정리\n앞부분과 뒷부분 전체"),
    );
    // 첫 줄로 만든 제목은 비어 있는 칸으로 시작한다
    expect(within(dialog).getByLabelText("제목")).toHaveValue("");
    await userEvent.clear(body);
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "저장할 내용을 입력해 주세요.",
    );
    expect(within(dialog).getByRole("button", { name: "저장" })).toBeDisabled();
    await userEvent.type(body, "새 내용");
    await userEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(calls).toEqual([
      {
        method: "PATCH",
        path: "/api/bookmarks/memo-1",
        body: { body: "새 내용" },
      },
    ]);
  });

  it("AC-08: 이미지 수정 모달은 [원본 열기] 대신 [크게 보기]다", async () => {
    setup(<BookmarkList status="active" />, { items: [IMAGE] });
    await userEvent.click(
      await screen.findByRole("button", { name: "캡처.png" }),
    );
    const dialog = screen.getByRole("dialog", { name: "이미지 수정" });
    expect(
      within(dialog).getByRole("link", { name: "크게 보기" }),
    ).toHaveAttribute("href", expect.stringContaining("/files/a.png"));
    expect(within(dialog).queryByText("원본 열기")).not.toBeInTheDocument();
  });
});
