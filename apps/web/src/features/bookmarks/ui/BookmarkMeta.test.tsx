import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookmarkList } from "./BookmarkList";
import { SaveBookmarkForm } from "./SaveBookmarkForm";

type Thumb = { status: "pending" | "ready" | "failed"; url: string | null };

function item(n: number, thumbnail: Thumb, extra: object = {}) {
  return {
    id: `id-${n}`,
    url: `https://www.instagram.com/p/${n}/`,
    normalizedUrl: `https://www.instagram.com/p/${n}/`,
    kind: "link",
    bodyPreview: null,
    bodyLength: null,
    createdAt: new Date(Date.UTC(2026, 0, n)).toISOString(),
    deletedAt: null,
    title: null,
    displayTitle: `레퍼런스 ${n}`,
    tags: [],
    buckets: [],
    thumbnail,
    ...extra,
  };
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

function wrap(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("링크 저장 시 제목·태그와 썸네일 (FEAT-010)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("AC-01·02: Enter·쉼표로 태그 칩을 만들고, 같은 이름은 하나로, 입력 중인 글자도 저장할 때 태그로 보낸다", async () => {
    const bodies: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
        bodies.push(JSON.parse(String(init.body)));
        return json(201, item(1, { status: "pending", url: null }));
      }),
    );
    wrap(<SaveBookmarkForm />);

    await userEvent.type(
      screen.getByLabelText("저장할 링크나 글"),
      "https://www.instagram.com/p/1/",
    );
    // 제목·태그는 "추가 정보 입력하기"를 펼쳐야 보인다(LINK-01)
    await userEvent.click(
      screen.getByRole("switch", { name: "추가 정보 입력하기 (선택)" }),
    );
    await userEvent.type(screen.getByLabelText("제목 (선택)"), "랜딩 모션");
    const tagBox = screen.getByLabelText(/태그/, { selector: "input" });
    await userEvent.type(tagBox, "모션{Enter}Reel,reel,  REEL {Enter}랜딩");
    const chips = within(screen.getByRole("list", { name: "추가한 태그" }));
    expect(chips.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "모션×",
      "Reel×",
    ]);

    await userEvent.click(screen.getByRole("button", { name: "저장" }));

    await vi.waitFor(() =>
      expect(bodies[0]).toEqual({
        url: "https://www.instagram.com/p/1/",
        title: "랜딩 모션",
        tags: ["모션", "Reel", "랜딩"],
      }),
    );
    await vi.waitFor(() =>
      expect(
        screen.queryByRole("list", { name: "추가한 태그" })?.children,
      ).toHaveLength(0),
    );
  });

  it("AC-01: 빈 입력에서 Backspace는 마지막 태그를 지우고, 칩의 삭제 버튼으로도 지운다", async () => {
    wrap(<SaveBookmarkForm />);
    await userEvent.click(
      screen.getByRole("switch", { name: "추가 정보 입력하기 (선택)" }),
    );
    const tagBox = screen.getByLabelText(/태그/, { selector: "input" });
    await userEvent.type(tagBox, "a{Enter}b{Enter}c{Enter}{Backspace}");
    await userEvent.click(screen.getByRole("button", { name: "태그 a 삭제" }));

    const chips = within(screen.getByRole("list", { name: "추가한 태그" }));
    expect(chips.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "b×",
    ]);
  });

  it("AC-04~07: 표시 제목·도메인·태그와 썸네일 상태(ready 이미지, pending 안내, failed 캡처 올리기)를 보여 준다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        new URL(String(input), "http://local").pathname === "/api/categories"
          ? json(200, { items: [], totalCount: 3, uncategorizedCount: 3 })
          : json(200, {
              items: [
                item(
                  1,
                  {
                    status: "ready",
                    url: "/api/files/thumbnails/a.jpg?exp=1&sig=s",
                  },
                  {
                    tags: [{ id: "t1", name: "모션" }],
                    buckets: [],
                  },
                ),
                item(2, { status: "pending", url: null }),
                item(3, { status: "failed", url: null }),
              ],
              nextCursor: null,
            }),
      ),
    );
    wrap(<BookmarkList status="active" />);

    const first = (
      await screen.findByRole("link", { name: "레퍼런스 1" })
    ).closest("li")!;
    // 장식 이미지(alt="")라 역할이 없다. 표시 제목이 이름 역할을 한다.
    // 불러오기 실패 감지(onError) 때문에 Next 이미지가 src를 절대 주소로 다시 쓴다
    expect(first.querySelector("img")?.getAttribute("src")).toMatch(
      /\/api\/files\/thumbnails\/a\.jpg\?exp=1&sig=s$/,
    );
    expect(within(first).getByText("www.instagram.com")).toBeInTheDocument();
    expect(within(first).getByText("#모션")).toBeInTheDocument();
    expect(screen.getByText("썸네일 가져오는 중")).toBeInTheDocument();
    // LINK-03(2026-12-01): 이미지는 수정 모달 안에서. 이미지가 없으면 "캡처 올리기", 있으면 "이미지 바꾸기".
    // ⋯ 메뉴에는 수정·삭제만 남는다
    await userEvent.click(
      screen.getByRole("button", { name: "더보기: 레퍼런스 3" }),
    );
    expect(
      screen.queryByRole("menuitem", { name: "캡처 올리기" }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("menuitem", { name: "수정" }));
    let dialog = await screen.findByRole("dialog", { name: "링크 수정" });
    expect(
      within(dialog).getByRole("button", { name: "캡처 올리기" }),
    ).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      screen.getByRole("button", { name: "더보기: 레퍼런스 1" }),
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "수정" }));
    dialog = await screen.findByRole("dialog", { name: "링크 수정" });
    expect(
      within(dialog).getByRole("button", { name: "이미지 바꾸기" }),
    ).toBeInTheDocument();
  });

  it("AC-06(LINK-03): 모달에서 이미지를 고르면 미리보기만 바뀌고 [저장] 때 PUT으로 보낸다. 실패하면 모달에 서버 문구, 다시 [저장]하면 올리고 닫는다", async () => {
    let uploaded = false;
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const path = new URL(String(input), "http://local").pathname;
        calls.push(`${init.method ?? "GET"} ${path}`);
        if (init.method === "PUT") {
          expect(init.body).toBeInstanceOf(FormData);
          if (!uploaded) {
            uploaded = true;
            return json(400, {
              code: "UNSUPPORTED_IMAGE",
              message: "JPG·PNG·WEBP·GIF 이미지만 올릴 수 있어요.",
              requestId: "r",
            });
          }
          return json(
            200,
            item(3, { status: "ready", url: "/x.jpg?exp=1&sig=s" }),
          );
        }
        if (path === "/api/categories") {
          return json(200, { items: [], totalCount: 1, uncategorizedCount: 1 });
        }
        return json(200, {
          items: [item(3, { status: "failed", url: null })],
          nextCursor: null,
        });
      }),
    );
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
    const { container } = wrap(<BookmarkList status="active" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "더보기: 레퍼런스 3" }),
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "수정" }));
    const dialog = await screen.findByRole("dialog", { name: "링크 수정" });
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff])], "a.jpg", {
      type: "image/jpeg",
    });
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;

    await userEvent.upload(input, file);
    // 고르기만 해서는 보내지 않는다
    expect(within(dialog).getByText("새 이미지")).toBeInTheDocument();
    expect(calls.some((c) => c.startsWith("PUT"))).toBe(false);

    await userEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    expect(
      await within(dialog).findByText(
        "JPG·PNG·WEBP·GIF 이미지만 올릴 수 있어요.",
      ),
    ).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "저장" }));
    await vi.waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      calls.filter((c) => c === "PUT /api/bookmarks/id-3/thumbnail"),
    ).toHaveLength(2);
    await vi.waitFor(() =>
      expect(
        calls.filter((c) => c === "GET /api/bookmarks").length,
      ).toBeGreaterThanOrEqual(2),
    );
  });
});
