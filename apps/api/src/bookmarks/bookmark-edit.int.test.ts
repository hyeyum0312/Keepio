import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";
import { LinkPreviewFetcher } from "./link-preview.fetcher.js";

// FEAT-011 제목 수정(실제 PostgreSQL). 썸네일 수집은 외부 요청이라 실패하는 가짜로 둔다
const OFFLINE_FETCHER = {
  fetchPage: () => Promise.reject(new Error("offline")),
  fetchImage: () => Promise.reject(new Error("offline")),
};

describe("PATCH /api/bookmarks/:id (FEAT-011)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessTokens: AccessTokenService;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(LinkPreviewFetcher)
      .useValue(OFFLINE_FETCHER)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    accessTokens = app.get(AccessTokenService);
  });

  afterAll(async () => {
    await prisma.bookmark.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await app.close();
  });

  async function newUser() {
    const user = await prisma.user.create({ data: {} });
    createdUserIds.push(user.id);
    return user.id;
  }

  async function auth(userId: string) {
    return `Bearer ${await accessTokens.sign(userId)}`;
  }

  async function save(userId: string, body: object) {
    return request(app.getHttpServer())
      .post("/api/bookmarks")
      .set("Authorization", await auth(userId))
      .send(body);
  }

  async function patch(userId: string, id: string, body: object) {
    return request(app.getHttpServer())
      .patch(`/api/bookmarks/${id}`)
      .set("Authorization", await auth(userId))
      .send(body);
  }

  it("AC-01: 제목을 공백 정리해 바꾸고 표시 제목·출처(user)를 돌려준다. 목록에도 반영된다", async () => {
    const userId = await newUser();
    const saved = await save(userId, { url: "https://shop.example.com/p/1" });
    expect(saved.body.titleSource).toBe("site");

    const res = await patch(userId, saved.body.id, {
      title: "  다이어리   데이 체크 ",
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: saved.body.id,
      title: "다이어리 데이 체크",
      displayTitle: "다이어리 데이 체크",
      titleSource: "user",
    });
    const list = await request(app.getHttpServer())
      .get("/api/bookmarks")
      .set("Authorization", await auth(userId));
    expect(list.body.items[0].displayTitle).toBe("다이어리 데이 체크");
  });

  it("AC-02: 비우거나 null이면 사용자 제목을 지우고 사이트 이름으로 돌아간다", async () => {
    const userId = await newUser();
    const saved = await save(userId, {
      url: "https://smartstore.naver.com/diaday/products/13854531009",
      title: "직접 넣은 제목",
    });
    expect(saved.body.titleSource).toBe("user");

    const cleared = await patch(userId, saved.body.id, { title: "   " });
    expect(cleared.status).toBe(200);
    expect(cleared.body).toMatchObject({
      title: null,
      displayTitle: "diaday · 스마트스토어",
      titleSource: "site",
    });

    const again = await patch(userId, saved.body.id, { title: null });
    expect(again.status).toBe(200);
    expect(again.body.title).toBeNull();
  });

  it("AC-03: 500자를 넘기면 400 VALIDATION_FAILED, title이 없거나 문자열이 아니면 400", async () => {
    const userId = await newUser();
    const saved = await save(userId, { url: "https://example.com/long" });

    const long = await patch(userId, saved.body.id, {
      title: "가".repeat(501),
    });
    expect(long.status).toBe(400);
    expect(long.body).toMatchObject({
      code: "VALIDATION_FAILED",
      message: "제목은 500자까지 입력할 수 있어요.",
    });
    expect(
      (await patch(userId, saved.body.id, { title: "가".repeat(500) })).status,
    ).toBe(200);
    // 고칠 항목이 하나도 없는 요청과 문자열이 아닌 제목은 400(FEAT-008로 categoryId가 생긴 뒤에도 유지)
    expect((await patch(userId, saved.body.id, {})).status).toBe(400);
    expect((await patch(userId, saved.body.id, { title: 3 })).status).toBe(400);
  });

  it("AC-03: 남의 링크·휴지통의 링크·없는 ID는 404", async () => {
    const owner = await newUser();
    const other = await newUser();
    const saved = await save(owner, { url: "https://example.com/mine" });

    const foreign = await patch(other, saved.body.id, { title: "x" });
    expect(foreign.status).toBe(404);
    expect(foreign.body.message).toBe("링크를 찾을 수 없어요.");

    await request(app.getHttpServer())
      .delete(`/api/bookmarks/${saved.body.id}`)
      .set("Authorization", await auth(owner));
    expect((await patch(owner, saved.body.id, { title: "x" })).status).toBe(
      404,
    );
    expect((await patch(owner, "not-a-uuid", { title: "x" })).status).toBe(404);
  });

  it("FEAT-010 AC-21: 인스타그램 자동 제목의 Instagram의만 표시에서 빼고 사용자 제목은 보존한다", async () => {
    const userId = await newUser();
    const saved = await save(userId, {
      url: "https://www.instagram.com/p/title-test/",
    });
    await prisma.bookmark.update({
      where: { id: saved.body.id },
      data: { pageTitle: "Instagram의 오늘 기록" },
    });
    const list = await request(app.getHttpServer())
      .get("/api/bookmarks")
      .set("Authorization", await auth(userId));
    expect(list.body.items[0].displayTitle).toBe("오늘 기록");
    expect(list.body.items[0].titleSource).toBe("page");

    const titled = await patch(userId, saved.body.id, {
      title: "Instagram의 추억",
    });
    expect(titled.body.displayTitle).toBe("Instagram의 추억");
  });
  it("LINK-03: 태그를 보낸 목록으로 통째로 바꾸고(같은 이름은 하나로), 빈 배열이면 모두 뗀다", async () => {
    const userId = await newUser();
    const saved = await save(userId, {
      url: "https://example.com/tags",
      tags: ["모션", "랜딩"],
    });

    const res = await patch(userId, saved.body.id, {
      tags: [" 랜딩 ", "레퍼런스", "레퍼런스"],
    });
    expect(res.status).toBe(200);
    expect(res.body.tags.map((t: { name: string }) => t.name).sort()).toEqual(
      ["랜딩", "레퍼런스"].sort(),
    );

    const cleared = await patch(userId, saved.body.id, { tags: [] });
    expect(cleared.status).toBe(200);
    expect(cleared.body.tags).toEqual([]);
    // 뗀 태그 자체는 남는다(다른 링크·자동 완성에서 다시 쓸 수 있게)
    expect(await prisma.tag.count({ where: { userId } })).toBe(3);
  });

  it("LINK-03: 제목·카테고리·태그를 한 요청으로 함께 바꾼다. 태그가 10개를 넘으면 아무것도 바뀌지 않는다", async () => {
    const userId = await newUser();
    const category = await prisma.category.create({
      data: { userId, name: "디자인", normalizedName: "디자인" },
    });
    const saved = await save(userId, { url: "https://example.com/all" });

    const res = await patch(userId, saved.body.id, {
      title: "새 제목",
      categoryId: category.id,
      tags: ["a"],
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      title: "새 제목",
      category: { id: category.id, name: "디자인" },
    });
    expect(res.body.tags.map((t: { name: string }) => t.name)).toEqual(["a"]);

    const tooMany = await patch(userId, saved.body.id, {
      title: "바뀌면 안 됨",
      tags: Array.from({ length: 11 }, (_, i) => `t${i}`),
    });
    expect(tooMany.status).toBe(422);
    expect(tooMany.body.message).toBe(
      "링크 하나에 태그는 10개까지 달 수 있어요.",
    );
    const after = await prisma.bookmark.findUniqueOrThrow({
      where: { id: saved.body.id },
    });
    expect(after.title).toBe("새 제목");
  });

  it("LINK-03: 30자를 넘는 태그는 400, 휴지통의 링크는 404이고 태그가 바뀌지 않는다", async () => {
    const userId = await newUser();
    const saved = await save(userId, {
      url: "https://example.com/trash-tags",
      tags: ["원래"],
    });
    const long = await patch(userId, saved.body.id, {
      tags: ["가".repeat(31)],
    });
    expect(long.status).toBe(400);

    await request(app.getHttpServer())
      .delete(`/api/bookmarks/${saved.body.id}`)
      .set("Authorization", await auth(userId));
    const trashed = await patch(userId, saved.body.id, { tags: ["새것"] });
    expect(trashed.status).toBe(404);
    expect(
      await prisma.bookmarkTag.count({ where: { bookmarkId: saved.body.id } }),
    ).toBe(1);
  });
});
