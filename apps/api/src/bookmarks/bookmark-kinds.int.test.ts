import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";
import { BookmarkThumbnailsService } from "./bookmark-thumbnails.service.js";
import { LinkPreviewFetcher } from "./link-preview.fetcher.js";
import { ThumbnailStorage } from "./thumbnail.storage.js";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

describe("링크·메모·이미지 저장 (실제 PostgreSQL, FEAT-014)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessTokens: AccessTokenService;
  let baseUrl: string;
  const files = new Map<string, Buffer>();
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    let n = 0;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(LinkPreviewFetcher)
      .useValue({
        fetchPage: () => Promise.reject(new Error("offline")),
        fetchImage: () => Promise.reject(new Error("offline")),
      })
      .overrideProvider(ThumbnailStorage)
      .useValue({
        save: (bytes: Buffer) => {
          const key = `kinds-${++n}.png`;
          files.set(key, bytes);
          return Promise.resolve(key);
        },
        remove: (key: string | null) => {
          if (key) files.delete(key);
          return Promise.resolve();
        },
      })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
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
    const token = await accessTokens.sign(user.id);
    const call = (
      method: "get" | "post" | "patch" | "put" | "delete",
      path: string,
    ) =>
      request(baseUrl)
        [method](`/api${path}`)
        .set("Authorization", `Bearer ${token}`);
    return {
      id: user.id,
      call,
      save: (body: object) => call("post", "/bookmarks").send(body),
    };
  }

  it("AC-01: kind가 없으면 링크로 저장하고, 링크 응답에는 본문이 없다", async () => {
    const user = await newUser();
    const res = await user.save({ url: "https://example.com/kind" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      kind: "link",
      url: "https://example.com/kind",
      bodyPreview: null,
      bodyLength: null,
    });
  });

  it.each([
    ["메모에 주소 칸", { kind: "memo", body: "글", url: "https://a.com" }],
    ["메모 본문이 주소 하나", { kind: "memo", body: " https://a.com " }],
    ["링크에 본문", { kind: "link", url: "https://a.com", body: "글" }],
    ["이미지에 본문", { kind: "image", body: "글" }],
    ["이미지에 주소", { kind: "image", url: "https://a.com" }],
  ])("AC-01: %s → 400 KIND_MISMATCH", async (_name, body) => {
    const user = await newUser();
    const res = await user.save(body);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      code: "KIND_MISMATCH",
      message: "저장할 내용을 다시 확인해 주세요.",
    });
    expect(await prisma.bookmark.count({ where: { userId: user.id } })).toBe(0);
  });

  it("AC-01: 링크인데 주소가 없으면 지금처럼 400이다", async () => {
    const user = await newUser();
    expect((await user.save({})).body.code).toBe("VALIDATION_FAILED");
    expect((await user.save({ kind: "link" })).status).toBe(400);
    expect((await user.save({ kind: "video" })).status).toBe(400);
  });

  it("AC-03: 메모를 저장하면 첫 줄이 제목이고, 같은 메모도 따로 저장된다", async () => {
    const user = await newUser();
    const body = "  ## 랜딩 문구\n\nhttps://a.com 참고  ";
    const first = await user.save({ kind: "memo", body, tags: ["문구"] });
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      kind: "memo",
      url: null,
      normalizedUrl: null,
      title: null,
      displayTitle: "랜딩 문구",
      titleSource: "body",
      bodyPreview: "## 랜딩 문구\n\nhttps://a.com 참고",
      bodyLength: 26,
      tags: [{ name: "문구" }],
    });
    const second = await user.save({ kind: "memo", body });
    expect(second.status).toBe(201);
    expect(second.body.id).not.toBe(first.body.id);
  });

  it("AC-03: 빈 본문과 20,000자 초과는 거부하고, 20,000자는 저장한다", async () => {
    const user = await newUser();
    for (const body of [undefined, "", " \n "]) {
      const res = await user.save({ kind: "memo", body });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("MEMO_EMPTY");
    }
    const over = await user.save({ kind: "memo", body: "가".repeat(20_001) });
    expect(over.status).toBe(400);
    expect(over.body.code).toBe("MEMO_TOO_LONG");
    const max = await user.save({ kind: "memo", body: "가".repeat(20_000) });
    expect(max.status).toBe(201);
    expect(max.body.bodyPreview).toHaveLength(300);
    expect(max.body.bodyLength).toBe(20_000);
  });

  it("AC-08: 목록은 앞부분만, 상세는 전체를 주고 본문을 고치면 자동 제목도 바뀐다", async () => {
    const user = await newUser();
    const { body: memo } = await user.save({
      kind: "memo",
      body: `제목 줄\n${"나".repeat(500)}`,
    });
    const list = await user.call("get", "/bookmarks");
    expect(list.body.items[0].bodyPreview).toHaveLength(300);
    expect(list.body.items[0]).not.toHaveProperty("body");
    const detail = await user.call("get", `/bookmarks/${memo.id}`);
    expect(detail.body.body).toHaveLength(505);

    const edited = await user
      .call("patch", `/bookmarks/${memo.id}`)
      .send({ body: "새 제목\n내용" });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({
      displayTitle: "새 제목",
      bodyLength: 7,
    });
    const empty = await user
      .call("patch", `/bookmarks/${memo.id}`)
      .send({ body: "  " });
    expect(empty.body.code).toBe("MEMO_EMPTY");
  });

  it("AC-08: 링크에는 본문을 넣을 수 없고, 남의 메모는 보거나 고칠 수 없다", async () => {
    const owner = await newUser();
    const other = await newUser();
    const { body: link } = await owner.save({ url: "https://example.com/x" });
    const mismatch = await owner
      .call("patch", `/bookmarks/${link.id}`)
      .send({ body: "글" });
    expect(mismatch.body.code).toBe("KIND_MISMATCH");

    const { body: memo } = await owner.save({ kind: "memo", body: "비밀" });
    expect((await other.call("get", `/bookmarks/${memo.id}`)).status).toBe(404);
    const patch = await other
      .call("patch", `/bookmarks/${memo.id}`)
      .send({ body: "바꿈" });
    expect(patch.status).toBe(404);
  });

  it("AC-04: 이미지 항목을 만들고 파일을 올리면 이미지가 보인다", async () => {
    const user = await newUser();
    const { body: image } = await user.save({
      kind: "image",
      title: "캡처.png",
    });
    expect(image).toMatchObject({
      kind: "image",
      url: null,
      displayTitle: "캡처.png",
      thumbnail: { status: "pending", url: null },
    });
    const uploaded = await user
      .call("put", `/bookmarks/${image.id}/thumbnail`)
      .attach("file", PNG, "a.png");
    expect(uploaded.status).toBe(200);
    expect(uploaded.body.thumbnail.status).toBe("ready");
    // 파일이 있으면 링크처럼 휴지통으로 간다
    await user.call("delete", `/bookmarks/${image.id}`);
    const row = await prisma.bookmark.findUnique({ where: { id: image.id } });
    expect(row?.deletedAt).not.toBeNull();
  });

  it("AC-04: 업로드가 실패한 이미지 항목을 지우면 휴지통에 남지 않는다", async () => {
    const user = await newUser();
    const { body: image } = await user.save({ kind: "image" });
    expect(image.displayTitle).toBe("이미지");
    const bad = await user
      .call("put", `/bookmarks/${image.id}/thumbnail`)
      .attach("file", Buffer.from("not an image"), "a.png");
    expect(bad.body.code).toBe("UNSUPPORTED_IMAGE");
    expect((await user.call("delete", `/bookmarks/${image.id}`)).status).toBe(
      204,
    );
    expect(await prisma.bookmark.count({ where: { id: image.id } })).toBe(0);
  });

  it("AC-04: 올리다 만 이미지 항목은 서버가 시작할 때 지우고, 방금 만든 것은 둔다", async () => {
    const user = await newUser();
    const { body: old } = await user.save({ kind: "image" });
    const { body: fresh } = await user.save({ kind: "image" });
    await prisma.bookmark.update({
      where: { id: old.id },
      data: { createdAt: new Date(Date.now() - 60 * 60 * 1000) },
    });
    await app.get(BookmarkThumbnailsService).onModuleInit();
    const left = await prisma.bookmark.findMany({ where: { userId: user.id } });
    expect(left.map((b) => b.id)).toEqual([fresh.id]);
  });

  it("ADR-020: 메모에는 이미지를 올릴 수 없고 파일도 남지 않는다", async () => {
    const user = await newUser();
    const { body: memo } = await user.save({ kind: "memo", body: "글" });
    const before = files.size;
    const res = await user
      .call("put", `/bookmarks/${memo.id}/thumbnail`)
      .attach("file", PNG, "a.png");
    expect(res.status).toBe(404);
    expect(files.size).toBe(before);
  });

  it("AC-09: 메모도 카테고리·미분류 필터·휴지통·복구가 링크와 같다", async () => {
    const user = await newUser();
    const { body: category } = await user
      .call("post", "/categories")
      .send({ name: "문구" });
    const { body: memo } = await user.save({
      kind: "memo",
      body: "글",
      categoryId: category.id,
    });
    const inCategory = await user.call(
      "get",
      `/bookmarks?categoryId=${category.id}`,
    );
    expect(inCategory.body.items).toHaveLength(1);
    await user.call("delete", `/bookmarks/${memo.id}`);
    const trash = await user.call("get", "/bookmarks?status=deleted");
    expect(trash.body.items[0].id).toBe(memo.id);
    const restored = await user.call("post", `/bookmarks/${memo.id}/restore`);
    expect(restored.status).toBe(200);
  });

  it("AC-10: 공유 페이지에는 링크만 보이고 개수도 링크만 센다", async () => {
    const user = await newUser();
    const { body: link } = await user.save({ url: "https://example.com/pub" });
    const { body: memo } = await user.save({ kind: "memo", body: "비공개 글" });
    const { body: image } = await user.save({
      kind: "image",
      title: "비공개.png",
    });
    const { body: bucket } = await user
      .call("post", "/buckets")
      .send({ title: "공유" });
    await user
      .call("post", "/bucket-items")
      .send({
        bucketIds: [bucket.id],
        bookmarkIds: [link.id, memo.id, image.id],
      })
      .expect((r) => expect(r.status).toBeLessThan(300));
    const items = await user.call("get", `/buckets/${bucket.id}/items`);
    expect(items.body.items).toHaveLength(3);

    const { body: page } = await user
      .call("put", `/buckets/${bucket.id}/publication`)
      .send({ active: true, showNotes: true, layout: "card" });
    const open = await request(baseUrl).get(`/api/public/pages/${page.slug}`);
    expect(open.status).toBe(200);
    expect(open.body.items).toHaveLength(1);
    expect(JSON.stringify(open.body)).not.toContain("비공개");
    const shared = await user.call("get", "/publications");
    expect(shared.body.items[0].itemCount).toBe(1);
  });

  it("ADR-020: 종류와 주소·본문이 맞지 않는 행은 DB가 거부한다", async () => {
    const user = await newUser();
    await expect(
      prisma.bookmark.create({ data: { userId: user.id, kind: "link" } }),
    ).rejects.toThrow();
    await expect(
      prisma.bookmark.create({ data: { userId: user.id, kind: "memo" } }),
    ).rejects.toThrow();
    await expect(
      prisma.bookmark.create({
        data: { userId: user.id, kind: "image", body: "글" },
      }),
    ).rejects.toThrow();
  });
});
