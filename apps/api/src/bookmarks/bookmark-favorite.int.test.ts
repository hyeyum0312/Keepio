import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";
import { LinkPreviewFetcher } from "./link-preview.fetcher.js";

// FEAT-015 즐겨찾기(실제 PostgreSQL). 썸네일 수집은 외부 요청이라 실패하는 가짜로 둔다
const OFFLINE_FETCHER = {
  fetchPage: () => Promise.reject(new Error("offline")),
  fetchImage: () => Promise.reject(new Error("offline")),
};

describe("즐겨찾기 (FEAT-015)", () => {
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

  async function get(userId: string, path: string) {
    return request(app.getHttpServer())
      .get(path)
      .set("Authorization", await auth(userId));
  }

  it("AC-01·02: ★을 켜고 끄면 응답·목록의 favorite이 바뀐다. 새로 저장한 링크는 꺼져 있다", async () => {
    const userId = await newUser();
    const saved = await save(userId, { url: "https://fav.example.com/1" });
    expect(saved.body.favorite).toBe(false);

    const on = await patch(userId, saved.body.id, { favorite: true });
    expect(on.status).toBe(200);
    expect(on.body.favorite).toBe(true);
    // 이미 켜진 것을 다시 켜도 오류 없이 켜진 그대로
    expect(
      (await patch(userId, saved.body.id, { favorite: true })).body.favorite,
    ).toBe(true);

    const list = await get(userId, "/api/bookmarks");
    expect(list.body.items[0]).toMatchObject({
      id: saved.body.id,
      favorite: true,
    });

    const off = await patch(userId, saved.body.id, { favorite: false });
    expect(off.body.favorite).toBe(false);
  });

  it("AC-03·04: favorite=true면 즐겨찾기만(저장 순), 카테고리 응답에 즐겨찾기 수. 휴지통은 빠진다", async () => {
    const userId = await newUser();
    const a = await save(userId, { url: "https://fav.example.com/a" });
    const b = await save(userId, { url: "https://fav.example.com/b" });
    const c = await save(userId, { url: "https://fav.example.com/c" });
    await patch(userId, a.body.id, { favorite: true });
    await patch(userId, c.body.id, { favorite: true });
    await patch(userId, b.body.id, { favorite: true });
    await request(app.getHttpServer())
      .delete(`/api/bookmarks/${b.body.id}`)
      .set("Authorization", await auth(userId));

    const list = await get(userId, "/api/bookmarks?favorite=true");
    expect(list.status).toBe(200);
    expect(list.body.items.map((i: { id: string }) => i.id)).toEqual([
      c.body.id,
      a.body.id,
    ]);
    const cats = await get(userId, "/api/categories");
    expect(cats.body).toMatchObject({ totalCount: 2, favoriteCount: 2 });
  });

  it("AC-05: 남의 링크는 404, 잘못된 값은 400", async () => {
    const owner = await newUser();
    const other = await newUser();
    const saved = await save(owner, { url: "https://fav.example.com/x" });
    expect((await patch(other, saved.body.id, { favorite: true })).status).toBe(
      404,
    );
    expect(
      (await patch(owner, saved.body.id, { favorite: "yes" })).status,
    ).toBe(400);
    expect((await get(owner, "/api/bookmarks?favorite=1")).status).toBe(400);
  });
});
