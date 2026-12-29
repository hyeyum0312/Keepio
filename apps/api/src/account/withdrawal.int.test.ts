import { access, mkdir, writeFile } from "node:fs/promises";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { AuthRepository } from "../auth/auth.repository.js";
import { LinkPreviewFetcher } from "../bookmarks/link-preview.fetcher.js";
import { ThumbnailStorage } from "../bookmarks/thumbnail.storage.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";

// FEAT-019 회원 탈퇴(실제 PostgreSQL). 썸네일 수집은 외부 요청이라 실패하는 가짜로 둔다
const OFFLINE_FETCHER = {
  fetchPage: () => Promise.reject(new Error("offline")),
  fetchImage: () => Promise.reject(new Error("offline")),
};

describe("회원 탈퇴 (FEAT-019)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: ThumbnailStorage;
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
    storage = app.get(ThumbnailStorage);
    accessTokens = app.get(AccessTokenService);
    await mkdir(storage.root(), { recursive: true });
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    await prisma.bookmark.deleteMany({
      where: { userId: { in: createdUserIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await app.close();
  });

  async function call(
    userId: string,
    method: "get" | "post" | "put" | "delete",
    path: string,
    body?: object,
  ) {
    const req = request(app.getHttpServer())
      [method](path)
      .set("Authorization", `Bearer ${await accessTokens.sign(userId)}`);
    return body ? req.send(body) : req;
  }

  const exists = (key: string) =>
    access(storage.filePath(key)).then(
      () => true,
      () => false,
    );

  async function giveThumbnail(bookmarkId: string) {
    const key = `${crypto.randomUUID().replaceAll("-", "")}.png`;
    await writeFile(storage.filePath(key), "png");
    await prisma.bookmark.update({
      where: { id: bookmarkId },
      data: { thumbnailKey: key },
    });
    return key;
  }

  // 모든 표에 행이 하나 이상 있는 계정: 링크 2개(하나는 휴지통), 카테고리, 태그, 버킷, 공유 페이지, 비밀번호, 세션, 소셜
  async function fullAccount() {
    const email = `bye-${crypto.randomUUID()}@example.com`;
    const user = await prisma.user.create({
      data: {
        email,
        emailVerifiedAt: new Date(),
        passwordCredential: { create: { passwordHash: "x" } },
        oauthAccounts: {
          create: { provider: "google", subject: crypto.randomUUID() },
        },
        refreshTokens: {
          create: {
            tokenHash: crypto.getRandomValues(new Uint8Array(32)),
            familyId: crypto.randomUUID(),
            expiresAt: new Date(Date.now() + 60_000),
          },
        },
        emailTokens: {
          create: {
            tokenHash: crypto.getRandomValues(new Uint8Array(32)),
            purpose: "verify_email",
            expiresAt: new Date(Date.now() + 60_000),
          },
        },
      },
    });
    createdUserIds.push(user.id);
    const category = await call(user.id, "post", "/api/categories", {
      name: "레퍼런스",
    });
    const kept = await call(user.id, "post", "/api/bookmarks", {
      url: "https://kept.example/",
      title: "남은 링크",
      categoryId: category.body.id,
      tags: ["디자인"],
    });
    const trashed = await call(user.id, "post", "/api/bookmarks", {
      url: "https://trashed.example/",
      title: "휴지통 링크",
    });
    const keys = [
      await giveThumbnail(kept.body.id),
      await giveThumbnail(trashed.body.id),
    ];
    await call(user.id, "delete", `/api/bookmarks/${trashed.body.id}`);
    const bucket = await call(user.id, "post", "/api/buckets", {
      title: "브랜딩",
    });
    await call(user.id, "post", "/api/bucket-items", {
      bucketIds: [bucket.body.id],
      bookmarkIds: [kept.body.id],
    });
    const published = await call(
      user.id,
      "put",
      `/api/buckets/${bucket.body.id}/publication`,
      { active: true, showNotes: false, layout: "card" },
    );
    return {
      userId: user.id,
      email,
      keys,
      bucketId: bucket.body.id as string,
      slug: published.body.slug as string,
    };
  }

  async function rowCounts(userId: string, bucketId: string) {
    const where = { userId };
    return {
      user: await prisma.user.count({ where: { id: userId } }),
      password: await prisma.passwordCredential.count({ where }),
      oauth: await prisma.oAuthAccount.count({ where }),
      refresh: await prisma.refreshToken.count({ where }),
      emailToken: await prisma.emailToken.count({ where }),
      bookmark: await prisma.bookmark.count({ where }),
      category: await prisma.category.count({ where }),
      tag: await prisma.tag.count({ where }),
      workspace: await prisma.workspace.count({
        where: { ownerUserId: userId },
      }),
      bucket: await prisma.bucket.count({ where: { id: bucketId } }),
      publication: await prisma.publication.count({ where: { bucketId } }),
    };
  }

  it("AC-07: 휴지통 포함 링크 수와 공유 중인 페이지 수를 준다", async () => {
    const { userId, bucketId } = await fullAccount();
    const res = await call(userId, "get", "/api/me/withdrawal");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ bookmarkCount: 2, publicationCount: 1 });

    await call(userId, "put", `/api/buckets/${bucketId}/publication`, {
      active: false,
      showNotes: false,
      layout: "card",
    });
    const off = await call(userId, "get", "/api/me/withdrawal");
    expect(off.body.publicationCount).toBe(0);
  });

  it("AC-07·08: 로그인하지 않으면 401이고 아무것도 지우지 않는다", async () => {
    const server = app.getHttpServer();
    expect((await request(server).get("/api/me/withdrawal")).status).toBe(401);
    expect((await request(server).delete("/api/me")).status).toBe(401);
  });

  it("AC-08·12: 모든 표와 파일이 지워지고 쿠키가 비며, 다른 사용자는 그대로다", async () => {
    const me = await fullAccount();
    const other = await fullAccount();
    const before = await rowCounts(me.userId, me.bucketId);
    // 하나라도 0이면 아래 "모두 0"이 뜻이 없다
    expect(Object.values(before).every((n) => n > 0)).toBe(true);
    const otherBefore = await rowCounts(other.userId, other.bucketId);

    const res = await call(me.userId, "delete", "/api/me");
    expect(res.status).toBe(204);
    expect(String(res.headers["set-cookie"])).toMatch(
      /keepio_refresh=;.*Path=\/api\/auth.*Expires=Thu, 01 Jan 1970/,
    );

    const after = await rowCounts(me.userId, me.bucketId);
    expect(Object.values(after).every((n) => n === 0)).toBe(true);
    for (const key of me.keys) expect(await exists(key)).toBe(false);
    const page = await request(app.getHttpServer()).get(
      `/api/public/pages/${me.slug}`,
    );
    expect(page.status).toBe(404);

    expect(await rowCounts(other.userId, other.bucketId)).toEqual(otherBefore);
    for (const key of other.keys) expect(await exists(key)).toBe(true);
    await call(other.userId, "delete", "/api/me");
  });

  it("AC-10: 중간에 실패하면 전부 되돌리고 500, 파일도 그대로다", async () => {
    const me = await fullAccount();
    const before = await rowCounts(me.userId, me.bucketId);
    // 링크를 지운 뒤 사용자 삭제에서 실패하게 만든다
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION test_block_withdraw() RETURNS trigger AS $$
      BEGIN RAISE EXCEPTION 'blocked'; END $$ LANGUAGE plpgsql`);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER test_block_withdraw BEFORE DELETE ON users
      FOR EACH ROW EXECUTE FUNCTION test_block_withdraw()`);
    try {
      const res = await call(me.userId, "delete", "/api/me");
      expect(res.status).toBe(500);
      expect(res.body.code).toBe("INTERNAL_ERROR");
      expect(res.headers["set-cookie"]).toBeUndefined();
    } finally {
      await prisma.$executeRawUnsafe(
        "DROP TRIGGER test_block_withdraw ON users",
      );
      await prisma.$executeRawUnsafe("DROP FUNCTION test_block_withdraw()");
    }
    expect(await rowCounts(me.userId, me.bucketId)).toEqual(before);
    for (const key of me.keys) expect(await exists(key)).toBe(true);
    await call(me.userId, "delete", "/api/me");
  });

  it("AC-10: 파일을 못 지워도 탈퇴는 끝난다", async () => {
    const me = await fullAccount();
    vi.spyOn(storage, "remove").mockRejectedValue(new Error("disk"));
    const res = await call(me.userId, "delete", "/api/me");
    expect(res.status).toBe(204);
    expect((await rowCounts(me.userId, me.bucketId)).user).toBe(0);
  });

  it("AC-11: 남은 토큰으로 조회·저장하면 500이 아니라 401이다", async () => {
    const me = await fullAccount();
    await call(me.userId, "delete", "/api/me");
    const tries = [
      await call(me.userId, "get", "/api/me"),
      await call(me.userId, "get", "/api/me/withdrawal"),
      await call(me.userId, "delete", "/api/me"), // AC-14 두 번째 요청
      await call(me.userId, "post", "/api/bookmarks", {
        url: "https://late.example/",
      }),
      await call(me.userId, "post", "/api/categories", { name: "늦음" }),
      await call(me.userId, "post", "/api/buckets", { title: "늦음" }),
    ];
    for (const res of tries) {
      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        code: "UNAUTHENTICATED",
        message: "로그인이 필요해요.",
      });
    }
  });

  it("AC-13: 같은 이메일로 다시 가입하면 빈 계정이다", async () => {
    const me = await fullAccount();
    await call(me.userId, "delete", "/api/me");
    const again = await app.get(AuthRepository).resolveOAuthUser(
      "google",
      {
        subject: crypto.randomUUID(),
        email: me.email,
        emailVerified: true,
      },
      new Date(),
    );
    createdUserIds.push(again);
    expect(again).not.toBe(me.userId);
    const summary = await call(again, "get", "/api/me/withdrawal");
    expect(summary.body).toEqual({ bookmarkCount: 0, publicationCount: 0 });
  });

  it("AC-14: 저장과 겹치거나 동시에 두 번 눌러도 행이 남지 않는다", async () => {
    for (let round = 0; round < 5; round++) {
      const me = await fullAccount();
      const [first, second, ...saves] = await Promise.all([
        call(me.userId, "delete", "/api/me"),
        call(me.userId, "delete", "/api/me"),
        ...Array.from({ length: 6 }, (_, i) =>
          call(me.userId, "post", "/api/bookmarks", {
            url: `https://race${i}.example/`,
            tags: ["디자인", `태그${i}`],
          }),
        ),
      ]);
      expect([first.status, second.status].sort()).toEqual([204, 401]);
      for (const save of saves) expect([201, 401]).toContain(save.status);
      const after = await rowCounts(me.userId, me.bucketId);
      expect(Object.values(after).every((n) => n === 0)).toBe(true);
    }
  });
});
