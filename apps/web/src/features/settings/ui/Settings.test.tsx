import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthBootstrap, authFetch, RequireAuth } from "@/features/auth";
import { GoodbyeScreen } from "./GoodbyeScreen";
import { SettingsHome } from "./SettingsHome";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/settings",
}));

const LAST_LOGIN = "keepio.lastLoginMethod";

function json(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
  });
}

const serverError = () =>
  json(500, {
    code: "INTERNAL_ERROR",
    message: "일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요.",
    requestId: "r",
  });

type Reply = () => Response | Promise<Response>;

// 로그인된 설정 화면
async function renderSettings({
  email = "a@b.c",
  summary = () => json(200, { bookmarkCount: 1280, publicationCount: 3 }),
  withdraw = () => json(204),
}: { email?: string | null; summary?: Reply; withdraw?: Reply } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const key = `${init.method ?? "GET"} ${new URL(String(input), "http://local").pathname}`;
      switch (key) {
        case "POST /api/auth/refresh":
          return json(200, { accessToken: "t" });
        case "GET /api/me":
          return json(200, { id: "u1", email, emailVerified: true });
        case "GET /api/me/withdrawal":
          return summary();
        case "DELETE /api/me":
          return withdraw();
        // 앞 테스트에서 탈퇴했어도 다시 로그인된 상태로 시작하게 한다(401 → refresh)
        case "GET /login-again":
          return json(401, { code: "UNAUTHENTICATED" });
        default:
          throw new Error(`unexpected request ${key}`);
      }
    }),
  );
  await authFetch("/login-again");
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });
  render(
    <QueryClientProvider client={client}>
      <AuthBootstrap />
      <RequireAuth>
        <SettingsHome />
      </RequireAuth>
    </QueryClientProvider>,
  );
  return { client };
}

async function openWithdraw() {
  await userEvent.click(
    await screen.findByRole("button", { name: "회원 탈퇴" }),
  );
  return within(screen.getByRole("dialog"));
}

describe("설정과 회원 탈퇴 (FEAT-019)", () => {
  beforeEach(() => {
    replace.mockClear();
    window.localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("AC-06: 이메일·화면 모드·약관·방침 링크를 보인다", async () => {
    await renderSettings();
    expect(await screen.findByText("a@b.c")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /모드로 보기/ })).toBeVisible();
    expect(screen.getByRole("link", { name: "이용약관" })).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(
      screen.getByRole("link", { name: "개인정보처리방침" }),
    ).toHaveAttribute("href", "/privacy");
  });

  it("AC-06: 이메일이 없는 계정은 없다고 알린다", async () => {
    await renderSettings({ email: null });
    expect(
      await screen.findByText("등록된 이메일이 없어요"),
    ).toBeInTheDocument();
  });

  it("AC-07: 지워질 개수를 보이고, 체크해야 탈퇴할 수 있다", async () => {
    await renderSettings();
    const dialog = await openWithdraw();
    expect(await dialog.findByText(/저장한 링크 1,280개/)).toBeInTheDocument();
    expect(dialog.getByText(/공유 중인 페이지 3개/)).toBeInTheDocument();
    const submit = dialog.getByRole("button", { name: "탈퇴하기" });
    const check = dialog.getByRole("checkbox");
    expect(check).not.toBeChecked();
    expect(submit).toBeDisabled();
    await userEvent.click(check);
    expect(submit).toBeEnabled();
  });

  it("AC-07: 공유 중인 페이지가 없으면 그 줄을 숨긴다", async () => {
    await renderSettings({
      summary: () => json(200, { bookmarkCount: 0, publicationCount: 0 }),
    });
    const dialog = await openWithdraw();
    expect(await dialog.findByText(/저장한 링크 0개/)).toBeInTheDocument();
    expect(dialog.queryByText(/공유 중인 페이지/)).not.toBeInTheDocument();
  });

  it("AC-07: 개수를 못 받으면 서버 문구와 [다시 시도]만 있고 탈퇴를 막는다", async () => {
    let fail = true;
    await renderSettings({
      summary: () =>
        fail
          ? serverError()
          : json(200, { bookmarkCount: 2, publicationCount: 0 }),
    });
    const dialog = await openWithdraw();
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "일시적인 오류가 발생했어요.",
    );
    expect(dialog.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "탈퇴하기" })).toBeDisabled();
    fail = false;
    await userEvent.click(dialog.getByRole("button", { name: "다시 시도" }));
    expect(await dialog.findByText(/저장한 링크 2개/)).toBeInTheDocument();
  });

  it("AC-09: 탈퇴하면 /login이 아니라 /goodbye로 가고 캐시와 로그인 기록을 비운다", async () => {
    window.localStorage.setItem(LAST_LOGIN, "kakao");
    let finish!: () => void;
    const { client } = await renderSettings({
      withdraw: () =>
        new Promise((resolve) => {
          finish = () => resolve(json(204));
        }),
    });
    const dialog = await openWithdraw();
    await userEvent.click(await dialog.findByRole("checkbox"));
    await userEvent.click(dialog.getByRole("button", { name: "탈퇴하기" }));
    // 진행 중에는 다시 누르거나 닫을 수 없다
    expect(dialog.getByRole("button", { name: "탈퇴하는 중…" })).toBeDisabled();
    await userEvent.click(dialog.getByRole("button", { name: "닫기" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    finish();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/goodbye"));
    expect(replace).not.toHaveBeenCalledWith("/login");
    expect(window.localStorage.getItem(LAST_LOGIN)).toBeNull();
    expect(client.getQueryCache().getAll()).toHaveLength(0);
  });

  it("AC-10: 실패하면 창 안에 서버 문구를 보이고 로그인은 그대로다", async () => {
    window.localStorage.setItem(LAST_LOGIN, "email");
    await renderSettings({ withdraw: serverError });
    const dialog = await openWithdraw();
    await userEvent.click(await dialog.findByRole("checkbox"));
    await userEvent.click(dialog.getByRole("button", { name: "탈퇴하기" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "일시적인 오류가 발생했어요.",
    );
    expect(dialog.getByRole("button", { name: "탈퇴하기" })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(LAST_LOGIN)).toBe("email");
  });

  it("AC-09: 탈퇴 뒤 화면을 본 다음에는 다시 /login으로 보낸다", async () => {
    await renderSettings();
    const dialog = await openWithdraw();
    await userEvent.click(await dialog.findByRole("checkbox"));
    await userEvent.click(dialog.getByRole("button", { name: "탈퇴하기" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/goodbye"));

    render(<GoodbyeScreen />);
    expect(screen.getByRole("heading", { name: "탈퇴했어요" })).toBeVisible();
    expect(screen.getByRole("link", { name: "처음으로" })).toHaveAttribute(
      "href",
      "/login",
    );
    replace.mockClear();
    render(<RequireAuth>비밀</RequireAuth>);
    expect(replace).toHaveBeenCalledWith("/login");
  });
});
