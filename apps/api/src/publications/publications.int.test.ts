import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { LinkPreviewFetcher } from "../bookmarks/link-preview.fetcher.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";

// FEAT-018 공유 페이지(실제 PostgreSQL). 썸네일 수집은 외부 요청이라 실패하는 가짜로 둔다
const OFFLINE_FETCHER = {
  fetchPage: () => Promise.reject(new Error("offline")),
  fetchImage: () => Promise.reject(new Error("offline")),
};

describe("공유 페이지 (FEAT-018)", () => {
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

  async function call(
    userId: string,
    method: "get" | "post" | "patch" | "put" | "delete",
    path: string,
    body?: object,
  ) {
    const req = request(app.getHttpServer())
      [method](path)
      .set("Authorization", `Bearer ${await accessTokens.sign(userId)}`);
    return body ? req.send(body) : req;
  }

  // 로그인하지 않은 방문자
  function visit(slug: string) {
    return request(app.getHttpServer()).get(`/api/public/pages/${slug}`);
  }

  async function bucketWithLinks(userId: string, titles: string[]) {
    const bucket = await call(userId, "post", "/api/buckets", {
      title: "브랜딩",
      description: "톤 잡기용",
    });
    const ids: string[] = [];
    for (const [i, title] of titles.entries()) {
      const link = await call(userId, "post", "/api/bookmarks", {
        url: `https://www.site${i}.example/page?token=a${i}`,
        title,
      });
      ids.push(link.body.id);
    }
    if (ids.length > 0) {
      await call(userId, "post", "/api/bucket-items", {
        bucketIds: [bucket.body.id],
        bookmarkIds: ids,
      });
    }
    return { bucketId: bucket.body.id as string, ids };
  }

  function publish(
    userId: string,
    bucketId: string,
    active = true,
    showNotes = false,
    layout = "card",
  ) {
    return call(userId, "put", `/api/buckets/${bucketId}/publication`, {
      active,
      showNotes,
      layout,
    });
  }

  it("AC-01·05: 켜면 주소가 생기고 버킷 응답에 공유 상태와 메모 수가 붙는다", async () => {
    const userId = await newUser();
    const { bucketId, ids } = await bucketWithLinks(userId, ["하나", "둘"]);
    const before = await call(userId, "get", `/api/buckets/${bucketId}`);
    expect(before.body).toMatchObject({ publication: null, noteCount: 0 });
    await call(userId, "patch", `/api/buckets/${bucketId}/items/${ids[0]}`, {
      note: "메모",
    });

    const res = await publish(userId, bucketId);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ active: true, showNotes: false });
    expect(res.body.slug).toMatch(/^[A-Za-z0-9]{10}$/);

    const after = await call(userId, "get", `/api/buckets/${bucketId}`);
    expect(after.body).toMatchObject({ publication: res.body, noteCount: 1 });
    const list = await call(userId, "get", "/api/buckets");
    expect(list.body.items[0].publication).toEqual(res.body);
    expect(list.body.items[0]).not.toHaveProperty("noteCount");
  });

  it("AC-01: 동시에 켜도 행과 주소는 하나다", async () => {
    const userId = await newUser();
    const { bucketId } = await bucketWithLinks(userId, []);
    const results = await Promise.all(
      Array.from({ length: 8 }, () => publish(userId, bucketId)),
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(new Set(results.map((r) => r.body.slug)).size).toBe(1);
    expect(await prisma.publication.count({ where: { bucketId } })).toBe(1);
  });

  it("AC-02·03: 끄면 바로 404, 다시 켜면 같은 주소이고 켠 시각이 바뀐다", async () => {
    const userId = await newUser();
    const { bucketId } = await bucketWithLinks(userId, ["하나"]);
    expect((await publish(userId, bucketId, false)).status).toBe(404);

    const first = (await publish(userId, bucketId, true, true)).body;
    expect((await visit(first.slug)).status).toBe(200);
    const off = (await publish(userId, bucketId, false, true)).body;
    expect(off).toEqual({ ...first, active: false });
    expect((await visit(first.slug)).status).toBe(404);

    const again = (await publish(userId, bucketId, true, true)).body;
    expect(again.slug).toBe(first.slug);
    expect(Date.parse(again.publishedAt)).toBeGreaterThan(
      Date.parse(first.publishedAt),
    );
    expect((await visit(first.slug)).status).toBe(200);
  });

  it("AC-04: 공유 중에 메모 공개만 바꾸면 켠 시각은 그대로다", async () => {
    const userId = await newUser();
    const { bucketId, ids } = await bucketWithLinks(userId, ["하나"]);
    await call(userId, "patch", `/api/buckets/${bucketId}/items/${ids[0]}`, {
      note: "비밀 메모",
    });
    const first = (await publish(userId, bucketId)).body;
    const hidden = await visit(first.slug);
    expect(hidden.body.items[0].note).toBeNull();
    expect(hidden.text).not.toContain("비밀 메모");

    const shown = (await publish(userId, bucketId, true, true)).body;
    expect(shown.publishedAt).toBe(first.publishedAt);
    expect((await visit(first.slug)).body.items[0].note).toBe("비밀 메모");
  });

  it("FEAT-020 AC-06·07: 보기 방식을 저장하고, 껐다 켜도 켠 시각과 따로 남는다", async () => {
    const userId = await newUser();
    const { bucketId } = await bucketWithLinks(userId, ["하나"]);
    const first = (await publish(userId, bucketId)).body;
    expect(first.layout).toBe("card");
    expect((await visit(first.slug)).body.layout).toBe("card");

    const list = (await publish(userId, bucketId, true, false, "list")).body;
    expect(list).toEqual({ ...first, layout: "list" });
    expect((await visit(first.slug)).body.layout).toBe("list");

    await publish(userId, bucketId, false, false, "list");
    const bucket = await call(userId, "get", `/api/buckets/${bucketId}`);
    expect(bucket.body.publication).toMatchObject({
      active: false,
      layout: "list",
    });
  });

  it("FEAT-020 AC-09: 보기 방식이 없거나 다른 값이면 400이고 그대로 둔다", async () => {
    const userId = await newUser();
    const { bucketId } = await bucketWithLinks(userId, []);
    const { slug } = (await publish(userId, bucketId, true, false, "list"))
      .body;
    for (const body of [
      { active: true, showNotes: false },
      { active: true, showNotes: false, layout: "grid" },
      { active: true, showNotes: false, layout: null },
    ]) {
      const res = await call(
        userId,
        "put",
        `/api/buckets/${bucketId}/publication`,
        body,
      );
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_FAILED");
    }
    expect((await visit(slug)).body.layout).toBe("list");
  });

  it("AC-08·09: 로그인 없이 직접 순서대로 보이고, 정해 둔 값만 있다", async () => {
    const userId = await newUser();
    const { bucketId, ids } = await bucketWithLinks(userId, ["가", "나", "다"]);
    const category = await call(userId, "post", "/api/categories", {
      name: "비밀카테고리",
    });
    await call(userId, "patch", `/api/bookmarks/${ids[0]}`, {
      categoryId: category.body.id,
      tags: ["비밀태그"],
    });
    await call(userId, "put", `/api/buckets/${bucketId}/order`, {
      bookmarkIds: [ids[2], ids[0], ids[1]],
    });
    const { slug } = (await publish(userId, bucketId)).body;

    const res = await visit(slug);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(Object.keys(res.body).sort()).toEqual([
      "coverArt",
      "description",
      "itemCount",
      "items",
      "layout",
      "title",
      "updatedAt",
    ]);
    expect(res.body).toMatchObject({
      title: "브랜딩",
      description: "톤 잡기용",
      itemCount: 3,
    });
    expect(res.body.items.map((i: { title: string }) => i.title)).toEqual([
      "다",
      "가",
      "나",
    ]);
    expect(res.body.items[0]).toEqual({
      url: "https://www.site2.example/page?token=a2",
      title: "다",
      siteHost: "site2.example",
      thumbnail: null,
      faviconUrl: null,
      note: null,
    });
    for (const secret of [
      userId,
      bucketId,
      ...ids,
      "비밀카테고리",
      "비밀태그",
    ]) {
      expect(res.text).not.toContain(secret);
    }
  });

  it("FEAT-020 AC-10·11: 직접 올린 썸네일도 공개하고, 바꾸기 전 원본 주소는 주지 않는다", async () => {
    const userId = await newUser();
    const { bucketId, ids } = await bucketWithLinks(userId, ["자동", "직접"]);
    const key = (c: string) => `${c.repeat(32)}.png`;
    await prisma.bookmark.update({
      where: { id: ids[0] },
      data: {
        thumbnailKey: key("a"),
        thumbnailStatus: "ready",
        thumbnailSource: "auto",
      },
    });
    await prisma.bookmark.update({
      where: { id: ids[1] },
      data: {
        thumbnailKey: key("b"),
        thumbnailStatus: "ready",
        thumbnailSource: "upload",
        thumbnailSourceUrl: "https://cdn.example/og.png",
      },
    });
    const { slug } = (await publish(userId, bucketId)).body;
    const res = await visit(slug);
    expect(res.body.items[0].thumbnail.url).toContain(key("a"));
    expect(res.body.items[1].thumbnail.url).toContain(key("b"));
    expect(res.body.items[1].thumbnail.sourceUrl).toBeNull();
    expect(res.text).not.toContain("cdn.example/og.png");
  });

  it("AC-11: 버킷·원본 링크를 고치면 바로 반영되고, 휴지통 링크는 빠졌다가 복구하면 돌아온다", async () => {
    const userId = await newUser();
    const { bucketId, ids } = await bucketWithLinks(userId, ["하나", "둘"]);
    const { slug } = (await publish(userId, bucketId)).body;
    const titles = async () =>
      (await visit(slug)).body.items.map((i: { title: string }) => i.title);

    await call(userId, "patch", `/api/buckets/${bucketId}`, {
      title: "새 이름",
      coverArt: 3,
    });
    await call(userId, "patch", `/api/bookmarks/${ids[0]}`, {
      title: "고친 하나",
    });
    expect((await visit(slug)).body).toMatchObject({
      title: "새 이름",
      coverArt: 3,
    });
    expect(await titles()).toEqual(["고친 하나", "둘"]);

    await call(userId, "delete", `/api/bookmarks/${ids[0]}`);
    expect(await titles()).toEqual(["둘"]);
    expect((await visit(slug)).body.itemCount).toBe(1);
    await call(userId, "post", `/api/bookmarks/${ids[0]}/restore`);
    expect(await titles()).toEqual(["고친 하나", "둘"]);

    await call(userId, "post", `/api/buckets/${bucketId}/items/remove`, {
      bookmarkIds: [ids[1]],
    });
    expect(await titles()).toEqual(["고친 하나"]);
  });

  it("AC-12·21: 없는 주소·틀린 형식·꺼진 페이지·삭제된 버킷은 같은 404다", async () => {
    const userId = await newUser();
    const off = await bucketWithLinks(userId, []);
    const offSlug = (await publish(userId, off.bucketId)).body.slug;
    await publish(userId, off.bucketId, false);
    const gone = await bucketWithLinks(userId, []);
    const goneSlug = (await publish(userId, gone.bucketId)).body.slug;
    await call(userId, "delete", `/api/buckets/${gone.bucketId}`);
    expect(
      await prisma.publication.count({ where: { bucketId: gone.bucketId } }),
    ).toBe(0);

    for (const slug of ["AAAAAAAAAA", "x", "a%27b", offSlug, goneSlug]) {
      const res = await visit(slug);
      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        code: "NOT_FOUND",
        message: "지금은 볼 수 없는 페이지예요",
      });
    }
  });

  it("AC-16: 목록은 공유 중인 내 버킷만 최근에 켠 순으로 준다", async () => {
    const userId = await newUser();
    const other = await newUser();
    const a = await bucketWithLinks(userId, ["하나"]);
    const b = await bucketWithLinks(userId, []);
    const c = await bucketWithLinks(userId, []);
    const theirs = await bucketWithLinks(other, []);
    await publish(userId, a.bucketId);
    await publish(userId, b.bucketId);
    await publish(userId, c.bucketId);
    await publish(userId, c.bucketId, false);
    await publish(other, theirs.bucketId);

    const res = await call(userId, "get", "/api/publications");
    expect(res.status).toBe(200);
    expect(res.body.items.map((i: { id: string }) => i.id)).toEqual([
      b.bucketId,
      a.bucketId,
    ]);
    expect(res.body.items[1]).toMatchObject({
      title: "브랜딩",
      coverArt: null,
      itemCount: 1,
      description: "톤 잡기용",
      publication: { active: true, showNotes: false, layout: "card" },
    });
  });

  it("AC-20: 남의·없는 버킷은 404, 로그인하지 않으면 401, 본문이 틀리면 400", async () => {
    const userId = await newUser();
    const other = await newUser();
    const { bucketId } = await bucketWithLinks(userId, []);
    for (const id of [bucketId, crypto.randomUUID(), "not-a-uuid"]) {
      const res = await publish(other, id);
      expect(res.status).toBe(404);
      expect(res.body.message).toBe("버킷을 찾을 수 없어요.");
    }
    expect(await prisma.publication.count({ where: { bucketId } })).toBe(0);
    const server = request(app.getHttpServer());
    expect((await server.get("/api/publications")).status).toBe(401);
    expect(
      (
        await server
          .put(`/api/buckets/${bucketId}/publication`)
          .send({ active: true, showNotes: false })
      ).status,
    ).toBe(401);
    expect(
      (
        await call(userId, "put", `/api/buckets/${bucketId}/publication`, {
          active: "yes",
        })
      ).status,
    ).toBe(400);
  });
});
