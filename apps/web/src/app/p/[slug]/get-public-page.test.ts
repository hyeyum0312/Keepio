import { getPublicPage } from "./get-public-page";

afterEach(() => vi.unstubAllGlobals());

function stub(status: number, body: unknown = {}) {
  const fetchMock = vi.fn(
    async (..._args: Parameters<typeof fetch>) =>
      new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("공유 페이지 조회 (FEAT-018)", () => {
  it("AC-13: 저장해 두지 않고 받아 온다", async () => {
    const fetchMock = stub(200, { title: "버킷" });
    expect(await getPublicPage("AAAAAAAAAA")).toEqual({ title: "버킷" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/public\/pages\/AAAAAAAAAA$/);
    expect(init?.cache).toBe("no-store");
  });

  it("AC-12·13: 404만 없는 페이지로 보고, 서버 오류는 던진다", async () => {
    stub(404);
    expect(await getPublicPage("BBBBBBBBBB")).toBeNull();
    stub(500);
    await expect(getPublicPage("CCCCCCCCCC")).rejects.toThrow("500");
  });
});
