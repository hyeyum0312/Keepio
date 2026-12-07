import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";
import { LinkPreviewFetcher } from "./link-preview.fetcher.js";
import { ThumbnailStorage } from "./thumbnail.storage.js";

const OFFLINE_FETCHER = {
  fetchPage: () => Promise.reject(new Error("offline")),
  fetchImage: () => Promise.reject(new Error("offline")),
};
const PNG_TYPE = { ext: "png", mime: "image/png" } as const;

describe("휴지통 비우기 (실제 PostgreSQL, FEAT-002 AC-14, ADR-022)", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let tokens: AccessTokenService;
  let storage: ThumbnailStorage;
  let tempRoot: string;
  const userIds: string[] = [];

  beforeAll(async () => {
    tempRoot = await mkdtemp(path.join(tmpdir(), "keepio-trash-"));
    vi.stubEnv("STORAGE_DIR", path.join(tempRoot, ".storage"));
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(LinkPreviewFetcher)
      .useValue(OFFLINE_FETCHER)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
    tokens = app.get(AccessTokenService);
    storage = app.get(ThumbnailStorage);
  });

  afterAll(async () => {
    await prisma.bookmark.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
    await rm(tempRoot, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  async function newUser() {
    const user = await prisma.user.create({ data: {} });
    userIds.push(user.id);
    return user.id;
  }

  // 썸네일 파일까지 있는 링크. deleted면 휴지통에 둔다
  async function seed(userId: string, n: number, deleted: boolean) {
    const thumbnailKey = await storage.save(Buffer.from([n]), PNG_TYPE);
    return prisma.bookmark.create({
      data: {
        userId,
        originalUrl: `https://example.com/t${n}`,
        normalizedUrl: `https://example.com/t${n}`,
        thumbnailKey,
        thumbnailStatus: "ready",
        thumbnailSource: "upload",
        deletedAt: deleted ? new Date() : null,
      },
    });
  }

  async function emptyTrash(userId: string) {
    return request(baseUrl)
      .delete("/api/bookmarks/trash")
      .set("Authorization", `Bearer ${await tokens.sign(userId)}`);
  }

  async function files() {
    return readdir(storage.root()).catch(() => [] as string[]);
  }

  it("내 휴지통만 영구 삭제하고, 태그 연결·썸네일 파일도 지운다. 활성 링크와 다른 사용자의 휴지통은 그대로", async () => {
    const me = await newUser();
    const other = await newUser();
    const trashed1 = await seed(me, 1, true);
    const trashed2 = await seed(me, 2, true);
    const active = await seed(me, 3, false);
    const othersTrash = await seed(other, 4, true);
    const tag = await prisma.tag.create({
      data: { userId: me, name: "읽기", normalizedName: "읽기" },
    });
    await prisma.bookmarkTag.create({
      data: { bookmarkId: trashed1.id, tagId: tag.id },
    });

    const res = await emptyTrash(me);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deletedCount: 2 });
    const left = await prisma.bookmark.findMany({
      where: {
        id: { in: [trashed1.id, trashed2.id, active.id, othersTrash.id] },
      },
      select: { id: true },
    });
    expect(left.map((b) => b.id).sort()).toEqual(
      [active.id, othersTrash.id].sort(),
    );
    expect(await prisma.bookmarkTag.count({ where: { tagId: tag.id } })).toBe(
      0,
    );
    // 태그 자체는 남는다(태그 정리는 태그 기능의 몫)
    expect(await prisma.tag.count({ where: { id: tag.id } })).toBe(1);
    const remaining = await files();
    expect(remaining).not.toContain(trashed1.thumbnailKey);
    expect(remaining).not.toContain(trashed2.thumbnailKey);
    expect(remaining).toContain(active.thumbnailKey);
    expect(remaining).toContain(othersTrash.thumbnailKey);

    const list = await request(baseUrl)
      .get("/api/bookmarks")
      .query({ status: "deleted" })
      .set("Authorization", `Bearer ${await tokens.sign(me)}`);
    expect(list.body.items).toEqual([]);
  });

  it("휴지통이 비어 있어도 200 { deletedCount: 0 }(멱등)", async () => {
    const me = await newUser();
    await seed(me, 5, false);

    const first = await emptyTrash(me);
    const again = await emptyTrash(me);

    expect(first.status).toBe(200);
    expect(first.body).toEqual({ deletedCount: 0 });
    expect(again.body).toEqual({ deletedCount: 0 });
    expect(await prisma.bookmark.count({ where: { userId: me } })).toBe(1);
  });

  it("로그인하지 않으면 401", async () => {
    const res = await request(baseUrl).delete("/api/bookmarks/trash");
    expect(res.status).toBe(401);
  });
});
