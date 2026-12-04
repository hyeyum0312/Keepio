import type { INestApplication } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";
import { LinkPreviewFetcher } from "./link-preview.fetcher.js";

describe("FEAT-008 AC-19: 카테고리 일괄 변경", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tokens: AccessTokenService;
  const users: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(LinkPreviewFetcher)
      .useValue({
        fetchPage: () => Promise.reject(new Error("offline")),
        fetchImage: () => Promise.reject(new Error("offline")),
      })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    tokens = app.get(AccessTokenService);
  });

  afterAll(async () => {
    await prisma.bookmark.deleteMany({ where: { userId: { in: users } } });
    await prisma.category.deleteMany({ where: { userId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await app.close();
  });

  async function user() {
    const row = await prisma.user.create({ data: {} });
    users.push(row.id);
    return row.id;
  }

  async function bookmark(userId: string, suffix: string) {
    return prisma.bookmark.create({
      data: {
        userId,
        originalUrl: `https://example.com/${suffix}`,
        normalizedUrl: `https://example.com/${suffix}`,
      },
    });
  }

  async function bulk(userId: string, ids: string[], categoryId: string) {
    return request(app.getHttpServer())
      .post("/api/bookmarks/bulk")
      .set("Authorization", `Bearer ${await tokens.sign(userId)}`)
      .send({ ids, categoryId });
  }

  it("선택한 활성 링크 모두를 한 트랜잭션으로 옮긴다", async () => {
    const owner = await user();
    const category = await prisma.category.create({
      data: { userId: owner, name: "디자인", normalizedName: "디자인" },
    });
    const a = await bookmark(owner, `bulk-a-${owner}`);
    const b = await bookmark(owner, `bulk-b-${owner}`);
    const result = await bulk(owner, [a.id, b.id], category.id);
    expect(result.status).toBe(200);
    expect(result.body.updatedCount).toBe(2);
    expect(
      (await prisma.bookmark.findUniqueOrThrow({ where: { id: a.id } }))
        .categoryId,
    ).toBe(category.id);
    expect(
      (await prisma.bookmark.findUniqueOrThrow({ where: { id: b.id } }))
        .categoryId,
    ).toBe(category.id);
  });

  it("남의 링크가 섞이면 404이고 내 링크도 바뀌지 않는다", async () => {
    const owner = await user();
    const other = await user();
    const category = await prisma.category.create({
      data: { userId: owner, name: "여행", normalizedName: "여행" },
    });
    const mine = await bookmark(owner, `bulk-mine-${owner}`);
    const theirs = await bookmark(other, `bulk-theirs-${other}`);
    const result = await bulk(owner, [mine.id, theirs.id], category.id);
    expect(result.status).toBe(404);
    expect(
      (await prisma.bookmark.findUniqueOrThrow({ where: { id: mine.id } }))
        .categoryId,
    ).toBeNull();
  });

  it("휴지통 링크가 섞이거나 카테고리가 남의 것이면 전체 변경을 거부한다", async () => {
    const owner = await user();
    const other = await user();
    const mine = await bookmark(owner, `bulk-active-${owner}`);
    const deleted = await prisma.bookmark.create({
      data: {
        userId: owner,
        originalUrl: `https://example.com/bulk-deleted-${owner}`,
        normalizedUrl: `https://example.com/bulk-deleted-${owner}`,
        deletedAt: new Date(),
      },
    });
    const ownCategory = await prisma.category.create({
      data: { userId: owner, name: "업무", normalizedName: "업무" },
    });
    const foreignCategory = await prisma.category.create({
      data: { userId: other, name: "개인", normalizedName: "개인" },
    });
    expect(
      (await bulk(owner, [mine.id, deleted.id], ownCategory.id)).status,
    ).toBe(404);
    expect((await bulk(owner, [mine.id], foreignCategory.id)).status).toBe(404);
    expect(
      (await prisma.bookmark.findUniqueOrThrow({ where: { id: mine.id } }))
        .categoryId,
    ).toBeNull();
  });

  it("대상이 100개를 넘으면 요청 검증에서 거부한다", async () => {
    const owner = await user();
    const category = await prisma.category.create({
      data: { userId: owner, name: "자료", normalizedName: "자료" },
    });
    const result = await bulk(
      owner,
      Array.from({ length: 101 }, () => randomUUID()),
      category.id,
    );
    expect(result.status).toBe(400);
    expect(result.body.code).toBe("VALIDATION_FAILED");
  });
});
