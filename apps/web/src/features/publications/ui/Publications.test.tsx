import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { sharedDate } from "../lib/shared-date";
import { PublicPage } from "./PublicPage";
import { SharedPagesHome } from "./SharedPagesHome";
import { ShareModal } from "./ShareModal";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const PUBLICATION = {
  slug: "7hQ2mXc9Tk",
  active: true,
  showNotes: false,
  publishedAt: new Date().toISOString(),
};
const BUCKET = { id: "b1", title: "브랜딩 무드보드" };
const PATH = "/api/buckets/b1/publication";

type Call = { method: string; path: string; body?: unknown };

function stubServer(routes: Record<string, (call: Call) => Response>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const call: Call = {
        method: init.method ?? "GET",
        path: new URL(String(input), "http://local").pathname,
        body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
      };
      calls.push(call);
      return (
        routes[`${call.method} ${call.path}`]?.(call) ??
        json(404, { message: "없음" })
      );
    }),
  );
  return calls;
}

// 보낸 값을 그대로 저장한 것처럼 답한다
const saved = (call: Call) =>
  json(200, { ...PUBLICATION, ...(call.body as object) });

function renderWithClient(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

afterEach(() => vi.unstubAllGlobals());

describe("BKT-02-M2 공유 페이지 만들기·관리 (FEAT-018)", () => {
  it("AC-01·06: 공개 범위를 보여 주고, 시작하면 같은 모달에서 주소를 복사할 수 있다", async () => {
    const calls = stubServer({ [`PUT ${PATH}`]: saved });
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    renderWithClient(
      <ShareModal
        bucket={BUCKET}
        publication={null}
        noteCount={3}
        onClose={() => {}}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "공유 페이지 만들기" });
    expect(within(dialog).getByText("링크 제목, 주소, 썸네일")).toBeVisible();
    expect(within(dialog).getByText("직접 올린 썸네일 이미지")).toBeVisible();
    expect(within(dialog).getByText(/메모 3개가 함께/)).toBeVisible();
    expect(
      within(dialog).getByRole("switch", { name: "버킷 메모도 보이기" }),
    ).not.toBeChecked();

    await user.click(
      within(dialog).getByRole("button", { name: "공유 시작하기" }),
    );
    const manage = await screen.findByRole("dialog", { name: "공유 중이에요" });
    expect(calls[0].body).toEqual({ active: true, showNotes: false });
    expect(within(manage).getByLabelText("공유 주소")).toHaveValue(
      "localhost:3000/p/7hQ2mXc9Tk",
    );
    expect(
      within(manage).getByRole("link", { name: "페이지 열기" }),
    ).toHaveAttribute("href", "/p/7hQ2mXc9Tk");

    await user.click(within(manage).getByRole("button", { name: "주소 복사" }));
    expect(writeText).toHaveBeenCalledWith(
      "http://localhost:3000/p/7hQ2mXc9Tk",
    );
    expect(
      await within(manage).findByRole("button", { name: "복사했어요" }),
    ).toBeVisible();
  });

  it("메모가 없으면 메모 스위치를 숨기고, 전에 켜 뒀어도 끈 채로 시작한다", async () => {
    const calls = stubServer({ [`PUT ${PATH}`]: saved });
    renderWithClient(
      <ShareModal
        bucket={BUCKET}
        publication={{ ...PUBLICATION, active: false, showNotes: true }}
        noteCount={0}
        onClose={() => {}}
      />,
    );
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "공유 시작하기" }),
    );
    await waitFor(() =>
      expect(calls[0]?.body).toEqual({ active: true, showNotes: false }),
    );
  });

  it("AC-04: 공유 중 메모 스위치는 바로 저장하고, 실패하면 되돌리고 서버 문구를 보인다", async () => {
    let fail = false;
    const calls = stubServer({
      [`PUT ${PATH}`]: (c) =>
        fail ? json(500, { message: "잠시 뒤 다시 시도해 주세요." }) : saved(c),
    });
    renderWithClient(
      <ShareModal
        bucket={BUCKET}
        publication={PUBLICATION}
        onClose={() => {}}
      />,
    );
    const notes = screen.getByRole("switch", { name: "버킷 메모도 보이기" });
    await userEvent.click(notes);
    await waitFor(() =>
      expect(calls[0]?.body).toEqual({ active: true, showNotes: true }),
    );
    expect(notes).toBeChecked();

    fail = true;
    await userEvent.click(notes);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "잠시 뒤 다시 시도해 주세요.",
    );
    expect(notes).toBeChecked();
  });

  it("AC-02: 끄기는 확인한 뒤에만 보내고 모달을 닫는다", async () => {
    const calls = stubServer({ [`PUT ${PATH}`]: saved });
    const onClose = vi.fn();
    renderWithClient(
      <ShareModal
        bucket={BUCKET}
        publication={PUBLICATION}
        onClose={onClose}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "공유 끄기" }));
    expect(calls).toHaveLength(0);
    const confirm = screen.getByRole("dialog", { name: "공유를 끌까요?" });
    await userEvent.click(
      within(confirm).getByRole("button", { name: "공유 끄기" }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(calls[0].body).toEqual({ active: false, showNotes: false });
  });

  it("AC-06: 복사가 막히면 직접 복사하라고 안내한다", async () => {
    stubServer({});
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied"),
    );
    renderWithClient(
      <ShareModal
        bucket={BUCKET}
        publication={PUBLICATION}
        onClose={() => {}}
      />,
    );
    await user.click(screen.getByRole("button", { name: "주소 복사" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "주소를 길게 눌러 복사해 주세요.",
    );
  });
});

describe("PUB-01 공유한 페이지 (FEAT-018 AC-16)", () => {
  it("공유 중인 버킷과 주소를 보이고, [공유 관리]로 모달을 연다", async () => {
    stubServer({
      "GET /api/publications": () =>
        json(200, {
          items: [
            {
              ...BUCKET,
              coverArt: null,
              itemCount: 8,
              publication: { ...PUBLICATION, showNotes: true },
            },
          ],
        }),
    });
    renderWithClient(<SharedPagesHome />);
    expect(
      await screen.findByRole("link", { name: "브랜딩 무드보드" }),
    ).toHaveAttribute("href", "/buckets/b1");
    expect(screen.getByText("링크 8개 · 오늘 공유")).toBeVisible();
    expect(
      screen.getByText("localhost:3000/p/7hQ2mXc9Tk · 메모 보임"),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /공유 관리/ }));
    expect(screen.getByRole("dialog", { name: "공유 중이에요" })).toBeVisible();
  });

  it("없으면 버킷으로 안내하고, 실패하면 서버 문구와 [다시 시도]를 보인다", async () => {
    let ok = false;
    stubServer({
      "GET /api/publications": () =>
        ok ? json(200, { items: [] }) : json(500, { message: "서버 문구" }),
    });
    renderWithClient(<SharedPagesHome />);
    expect(await screen.findByText("서버 문구")).toBeVisible();
    ok = true;
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(
      await screen.findByText("아직 공유한 페이지가 없어요"),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "버킷 보러 가기" }),
    ).toHaveAttribute("href", "/buckets");
  });

  it("공유한 날은 오늘이면 '오늘', 해가 다르면 연도를 붙인다", () => {
    const now = new Date(2026, 11, 22, 10);
    expect(sharedDate(new Date(2026, 11, 22, 1).toISOString(), now)).toBe(
      "오늘",
    );
    expect(sharedDate(new Date(2026, 11, 18).toISOString(), now)).toBe(
      "12월 18일",
    );
    expect(sharedDate(new Date(2025, 0, 2).toISOString(), now)).toBe(
      "2025년 1월 2일",
    );
  });
});

describe("PUBLIC-01 공유 페이지 (FEAT-018)", () => {
  const page = {
    title: "브랜딩 무드보드",
    description: "톤 잡기용",
    coverArt: 1,
    itemCount: 2,
    updatedAt: "2026-12-21T16:00:00.000Z",
    items: [
      {
        url: "https://press.stripe.com/",
        title: "Stripe Press",
        siteHost: "press.stripe.com",
        thumbnail: {
          url: null,
          sourceUrl: "https://press.stripe.com/og.png",
        },
        faviconUrl: null,
        note: "그리드 참고",
      },
      {
        url: "https://muji.com/a",
        title: "무인양품",
        siteHost: "muji.com",
        thumbnail: null,
        faviconUrl: null,
        note: null,
      },
    ],
  };

  it("AC-08·15: 제목·순서·메모를 보이고, 링크는 공유 주소를 넘기지 않고 새 탭으로 연다", () => {
    render(<PublicPage page={page} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "브랜딩 무드보드" }),
    ).toBeVisible();
    // 서버 시간대와 상관없이 한국 날짜
    expect(
      screen.getByText("링크 2개 · 2026년 12월 22일 업데이트"),
    ).toBeVisible();
    const rows = within(
      screen.getByRole("list", { name: "링크 목록" }),
    ).getAllByRole("listitem");
    expect(rows.map((r) => within(r).getByRole("heading").textContent)).toEqual(
      ["Stripe Press", "무인양품"],
    );
    const link = within(rows[0]).getByRole("link");
    expect(link).toHaveAttribute("href", "https://press.stripe.com/");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(rows[0]).getByText("그리드 참고")).toBeVisible();
  });

  it("AC-10: 썸네일이 없으면(직접 올린 것 포함) 이미지 대신 회색 면과 사이트 아이콘만 그린다", () => {
    const { container } = render(
      <PublicPage page={{ ...page, items: [page.items[1]] }} />,
    );
    expect(screen.getByTestId("favicon-tile")).toBeInTheDocument();
    expect(container.querySelector("li img")).toHaveAttribute(
      "src",
      "https://muji.com/favicon.ico",
    );
  });

  it("FEAT-019 AC-03·04: 푸터에 이용약관·개인정보처리방침·신고가 있다", () => {
    render(<PublicPage page={page} />);
    const nav = within(screen.getByRole("navigation", { name: "안내" }));
    expect(
      nav
        .getAllByRole("link")
        .map((a) => [a.textContent, a.getAttribute("href")]),
    ).toEqual([
      ["이용약관", "/terms"],
      ["개인정보처리방침", "/privacy"],
      ["신고", "/terms#report"],
    ]);
  });

  it("링크가 0개면 빈 안내를 보이고, 늘 라이트 모드다", () => {
    const { container } = render(
      <PublicPage page={{ ...page, itemCount: 0, items: [] }} />,
    );
    expect(screen.getByText("아직 담긴 링크가 없어요.")).toBeVisible();
    expect(container.firstChild).toHaveAttribute("data-theme", "light");
  });
});
