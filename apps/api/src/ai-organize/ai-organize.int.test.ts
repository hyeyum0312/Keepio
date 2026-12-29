import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";
import {
  AiOrganizeService,
  DAILY_LIMIT,
  TOTAL_DAILY_LIMIT,
} from "./ai-organize.service.js";
import {
  CategorySuggester,
  type SuggestInput,
  type Suggestion,
} from "./category-suggester.js";
import { kstDay } from "./lib/kst-day.js";

// 실제 AI 대신 테스트가 답을 정한다
class StubSuggester extends CategorySuggester {
  enabled = true;
  inputs: SuggestInput[] = [];
  answer: (input: SuggestInput, signal: AbortSignal) => Promise<Suggestion[]> =
    () => Promise.resolve([]);

  suggest(input: SuggestInput, signal: AbortSignal) {
    this.inputs.push(input);
    return this.answer(input, signal);
  }
}

describe("AI로 한 번에 정리 (실제 PostgreSQL, FEAT-021)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessTokens: AccessTokenService;
  let baseUrl: string;
  const ai = new StubSuggester();
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CategorySuggester)
      .useValue(ai)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
    accessTokens = app.get(AccessTokenService);
  });

  beforeEach(() => {
    ai.enabled = true;
    ai.inputs = [];
    ai.answer = () => Promise.resolve([]);
  });

  afterAll(async () => {
    await prisma.bookmark.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await app.close();
  });

  async function newUser() {
    const { id } = await prisma.user.create({ data: {} });
    createdUserIds.push(id);
    const token = await accessTokens.sign(id);
    let n = 0;
    return {
      id,
      get: () =>
        request(baseUrl)
          .get("/api/ai-organize")
          .set("Authorization", `Bearer ${token}`),
      post: (path: string, body?: object) =>
        request(baseUrl)
          .post(`/api/ai-organize/${path}`)
          .set("Authorization", `Bearer ${token}`)
          .send(body),
      category: (name: string) =>
        prisma.category.create({
          data: { userId: id, name, normalizedName: name },
        }),
      // 나중에 만든 것이 더 최근이다
      link: (url: string, data: object = {}) =>
        prisma.bookmark.create({
          data: {
            userId: id,
            originalUrl: url,
            normalizedUrl: url,
            createdAt: new Date(Date.now() + n++ * 1000),
            ...data,
          },
        }),
    };
  }

  const categoryOf = async (id: string) =>
    (await prisma.bookmark.findUniqueOrThrow({ where: { id } })).categoryId;

  it("AC-03·04: 미분류만 최근 순으로 제안하고, 제목 있는 링크의 정해진 값만 보낸다", async () => {
    const user = await newUser();
    const design = await user.category("디자인");
    const tag = await prisma.tag.create({
      data: { userId: user.id, name: "ui", normalizedName: "ui" },
    });
    await user.link("https://done.com/1", {
      categoryId: design.id,
      title: "끝",
    });
    await user.link("https://trash.com/1", {
      title: "휴지통",
      deletedAt: new Date(),
    });
    const untitled = await user.link("https://untitled.com/secret?token=abc");
    const titled = await user.link("https://www.site.com/me?email=a@b.c", {
      title: "버튼 모음",
      tags: { create: { tagId: tag.id } },
    });
    const memo = await prisma.bookmark.create({
      data: {
        userId: user.id,
        kind: "memo",
        body: "비밀 메모",
        createdAt: new Date(Date.now() + 60_000),
      },
    });
    ai.answer = () => Promise.resolve([{ link: 0, category: 0 }]);

    const res = await user.post("suggestions");
    expect(res.status).toBe(200);
    expect(
      res.body.items.map(
        (i: {
          bookmark: { id: string };
          categoryId: string;
          source: string;
        }) => [i.bookmark.id, i.categoryId, i.source],
      ),
    ).toEqual([
      [memo.id, null, "none"],
      [titled.id, design.id, "ai"],
      [untitled.id, null, "none"],
    ]);
    expect(res.body).toMatchObject({
      moreCount: 0,
      remainingToday: DAILY_LIMIT - 1,
    });
    expect(ai.inputs).toEqual([
      {
        categories: ["디자인"],
        links: [{ title: "버튼 모음", site: "site.com", tags: ["ui"] }],
      },
    ]);
    // 제안만으로는 아무것도 바뀌지 않는다
    expect(await categoryOf(titled.id)).toBeNull();
  });

  it("AC-03: 50개까지만 담고 나머지 수를 알린다", async () => {
    const user = await newUser();
    await user.category("하나");
    await prisma.bookmark.createMany({
      data: Array.from({ length: 53 }, (_, i) => ({
        userId: user.id,
        originalUrl: `https://many.com/${i}`,
        normalizedUrl: `https://many.com/${i}`,
      })),
    });
    const { body } = await user.post("suggestions");
    expect(body.items).toHaveLength(50);
    expect(body.moreCount).toBe(3);
  });

  it("AC-05: 제목이 없거나 AI가 못 고르면 같은 사이트를 많이 넣은 카테고리를 추천한다", async () => {
    const user = await newUser();
    const [shop, etc] = [
      await user.category("쇼핑"),
      await user.category("기타"),
    ];
    for (const i of [1, 2]) {
      await user.link(`https://www.coupang.com/vp/${i}`, {
        categoryId: shop.id,
      });
      await user.link(`https://www.youtube.com/watch?v=${i}`, {
        categoryId: etc.id,
      });
      await user.link(`https://tie.com/${i}`, {
        categoryId: i === 1 ? shop.id : etc.id,
      });
    }
    await user.link("https://www.coupang.com/vp/3", { categoryId: etc.id });
    await user.link("https://once.com/1", { categoryId: etc.id });
    const targets = {
      coupang: await user.link("https://m.coupang.com/vp/9"),
      youtube: await user.link("https://youtube.com/watch?v=9"),
      once: await user.link("https://once.com/9"),
      tie: await user.link("https://tie.com/9"),
    };
    const { body } = await user.post("suggestions");
    const result = new Map(
      body.items.map(
        (i: {
          bookmark: { id: string };
          categoryId: string;
          source: string;
        }) => [i.bookmark.id, `${i.source}:${i.categoryId}`],
      ),
    );
    expect(result.get(targets.coupang.id)).toBe(`history:${shop.id}`);
    for (const other of [targets.youtube, targets.once, targets.tie]) {
      expect(result.get(other.id)).toBe("none:null");
    }
    // 보낼 링크가 없으면 AI를 부르지 않고 횟수도 세지 않는다(AC-10)
    expect(ai.inputs).toHaveLength(0);
    expect(body.remainingToday).toBe(DAILY_LIMIT);
  });

  it("AC-10: 동시에 눌러도 하루 5번을 넘지 않고, 다 쓰면 429다", async () => {
    const user = await newUser();
    await user.category("하나");
    await user.link("https://a.com/1", { title: "제목" });
    const results = await Promise.all(
      Array.from({ length: 12 }, () => user.post("suggestions")),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(DAILY_LIMIT);
    const rejected = results.find((r) => r.status === 429);
    expect(rejected?.body).toMatchObject({
      code: "AI_DAILY_LIMIT",
      message: "오늘은 다 썼어요. 내일 다시 쓸 수 있어요.",
    });
    expect((await user.get()).body).toEqual({
      enabled: true,
      remainingToday: 0,
    });
  });

  it("AC-11: AI가 실패하면 503이고 횟수를 돌려준다", async () => {
    const user = await newUser();
    await user.category("하나");
    await user.link("https://a.com/1", { title: "제목" });
    ai.answer = () => Promise.reject(new Error("AI request failed status=529"));
    const res = await user.post("suggestions");
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({
      code: "AI_UNAVAILABLE",
      message: "지금은 정리하지 못했어요. 바뀐 것은 없어요.",
    });
    expect((await user.get()).body.remainingToday).toBe(DAILY_LIMIT);
  });

  it("AC-11: 화면을 닫으면 AI 호출을 취소하고, 이미 부른 횟수는 센다", async () => {
    const user = await newUser();
    await user.category("하나");
    await user.link("https://a.com/1", { title: "제목" });
    const cancelled = new Promise<void>((resolve) => {
      ai.answer = (_input, signal) =>
        new Promise((_, reject) => {
          signal.addEventListener("abort", () => {
            reject(new Error("aborted"));
            resolve();
          });
        });
    });
    const pending = user.post("suggestions");
    pending.end(() => {});
    await vi.waitFor(() => expect(ai.inputs).toHaveLength(1));
    pending.abort();
    await cancelled;
    expect((await user.get()).body.remainingToday).toBe(DAILY_LIMIT - 1);
  });

  it("AC-10: 서비스 전체 한도를 넘으면 부르지 않는다", async () => {
    const [user, heavy] = [await newUser(), await newUser()];
    await user.category("하나");
    await user.link("https://a.com/1", { title: "제목" });
    const row = {
      userId: heavy.id,
      day: new Date(kstDay(new Date())),
    };
    await prisma.aiUsage.create({ data: { ...row, count: TOTAL_DAILY_LIMIT } });
    const res = await user.post("suggestions");
    await prisma.aiUsage.delete({ where: { userId_day: row } });
    expect(res.status).toBe(503);
    expect(ai.inputs).toHaveLength(0);
  });

  it("AC-08·09: 고른 것만 한 번에 바꾸고, 그사이 바뀐 것은 건너뛰고, 되돌리기는 그대로인 것만 되돌린다", async () => {
    const user = await newUser();
    const [a, b] = [await user.category("가"), await user.category("나")];
    const first = await user.link("https://a.com/1");
    const second = await user.link("https://a.com/2");
    const already = await user.link("https://a.com/3", { categoryId: b.id });
    const trashed = await user.link("https://a.com/4", {
      deletedAt: new Date(),
    });
    const res = await user.post("apply", {
      items: [first, second, already, trashed].map((x) => ({
        bookmarkId: x.id,
        categoryId: a.id,
      })),
    });
    expect(res.status).toBe(200);
    expect(
      res.body.applied.map((x: { bookmarkId: string }) => x.bookmarkId).sort(),
    ).toEqual([first.id, second.id].sort());
    expect(await categoryOf(already.id)).toBe(b.id);

    await prisma.bookmark.update({
      where: { id: second.id },
      data: { categoryId: b.id },
    });
    const undo = await user.post("undo", { items: res.body.applied });
    expect(undo.body).toEqual({ undoneCount: 1 });
    expect(await categoryOf(first.id)).toBeNull();
    expect(await categoryOf(second.id)).toBe(b.id);
  });

  it("AC-12: 남의 링크는 바뀌지 않고, 남의 카테고리가 섞이면 아무것도 바꾸지 않는다", async () => {
    const [user, other] = [await newUser(), await newUser()];
    const mine = await user.category("내것");
    const theirs = await other.category("남의것");
    const myLink = await user.link("https://a.com/1");
    const theirLink = await other.link("https://b.com/1");
    const skipped = await user.post("apply", {
      items: [{ bookmarkId: theirLink.id, categoryId: mine.id }],
    });
    expect(skipped.body).toEqual({ applied: [] });
    const missing = await user.post("apply", {
      items: [{ bookmarkId: myLink.id, categoryId: theirs.id }],
    });
    expect(missing.status).toBe(404);
    expect(missing.body.message).toBe("카테고리를 찾을 수 없어요.");
    expect(await categoryOf(myLink.id)).toBeNull();
    await prisma.bookmark.update({
      where: { id: theirLink.id },
      data: { categoryId: theirs.id },
    });
    const undo = await user.post("undo", {
      items: [{ bookmarkId: theirLink.id, categoryId: theirs.id }],
    });
    expect(undo.body.undoneCount).toBe(0);
  });

  it("AC-08: 빈 목록과 같은 링크 두 번은 400이다", async () => {
    const user = await newUser();
    const item = {
      bookmarkId: crypto.randomUUID(),
      categoryId: crypto.randomUUID(),
    };
    expect((await user.post("apply", { items: [] })).status).toBe(400);
    expect((await user.post("apply", { items: [item, item] })).status).toBe(
      400,
    );
    expect((await user.post("undo", {})).status).toBe(400);
  });

  it("AC-13: 꺼져 있으면 상태는 꺼짐이고 제안은 503이다", async () => {
    ai.enabled = false;
    const user = await newUser();
    expect((await user.get()).body).toEqual({
      enabled: false,
      remainingToday: 0,
    });
    expect((await user.post("suggestions")).status).toBe(503);
  });

  it("30일이 지난 사용 기록만 지운다", async () => {
    const user = await newUser();
    const now = new Date("2026-12-29T18:10:00Z");
    await prisma.aiUsage.createMany({
      data: ["2026-11-29", "2026-11-30"].map((day) => ({
        userId: user.id,
        day: new Date(day),
        count: 1,
      })),
    });
    await app.get(AiOrganizeService).cleanUp(now);
    const left = await prisma.aiUsage.findMany({ where: { userId: user.id } });
    expect(left.map((r) => r.day.toISOString().slice(0, 10))).toEqual([
      "2026-11-30",
    ]);
  });
});
