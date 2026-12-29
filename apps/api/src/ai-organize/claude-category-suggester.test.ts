import { afterEach, describe, expect, it, vi } from "vitest";
import { ClaudeCategorySuggester } from "./claude-category-suggester.js";

const INPUT = {
  categories: ["디자인", "개발"],
  links: [
    { title: "버튼 모음", site: "a.com", tags: ["ui"] },
    { title: "노드 가이드", site: "b.com", tags: [] },
  ],
};

function answer(body: unknown, status = 200) {
  const fetchMock = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function message(text: string, stop_reason = "end_turn") {
  return { stop_reason, content: [{ type: "text", text }], usage: {} };
}

// 실제 API는 부르지 않는다. 공식 문서의 요청·응답 모양에 맞춘 확인이다
describe("Claude 요청 (FEAT-021, ADR-029)", () => {
  afterEach(() => vi.unstubAllGlobals());
  const run = () =>
    new ClaudeCategorySuggester("key").suggest(
      INPUT,
      new AbortController().signal,
    );

  it("AC-04: 제목·사이트·태그·카테고리 이름만 번호와 함께 보내고 답의 번호를 자리로 바꾼다", async () => {
    const fetchMock = answer(
      message('{"results":[{"link":1,"category":1},{"link":2,"category":0}]}'),
    );
    expect(await run()).toEqual([
      { link: 0, category: 0 },
      { link: 1, category: -1 },
    ]);
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const body = JSON.parse(init.body as string) as {
      messages: { content: string }[];
    };
    expect(JSON.parse(body.messages[0].content)).toEqual({
      categories: [
        { n: 1, name: "디자인" },
        { n: 2, name: "개발" },
      ],
      links: [
        { n: 1, title: "버튼 모음", site: "a.com", tags: ["ui"] },
        { n: 2, title: "노드 가이드", site: "b.com", tags: [] },
      ],
    });
  });

  it.each([
    ["오류 응답", { error: {} }, 529],
    ["중간에 끊김", message('{"results":[', "max_tokens"), 200],
    ["JSON이 아님", message("죄송해요"), 200],
    ["모양이 다름", message('{"other":1}'), 200],
  ])("AC-11: %s이면 실패한다", async (_name, body, status) => {
    answer(body, status);
    await expect(run()).rejects.toThrow(/^AI /);
  });
});
