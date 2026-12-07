import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module.js";
import { AccessTokenService } from "../auth/access-token.service.js";
import { LinkPreviewFetcher } from "../bookmarks/link-preview.fetcher.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { setupApp } from "../setup-app.js";

// FEAT-016 버킷(실제 PostgreSQL). 썸네일 수집은 외부 요청이라 실패하는 가짜로 둔다
const OFFLINE_FETCHER = {
  fetchPage: () => Promise.reject(new Error("offline")),
  fetchImage: () => Promise.reject(new Error("offline")),
};

describe("버킷 (FEAT-016)", () => {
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

  async function saveLink(userId: string, url: string, title?: string) {
    const res = await call(userId, "post", "/api/bookmarks", { url, title });
    expect(res.status).toBe(201);
    return res.body.id as string;
  }

  async function createBucket(userId: string, title: string) {
    const res = await call(userId, "post", "/api/buckets", { title });
    expect(res.status).toBe(201);
    return res.body.id as string;
  }

  async function add(userId: string, bucketIds: string[], ids: string[]) {
    return call(userId, "post", "/api/bucket-items", {
      bucketIds,
      bookmarkIds: ids,
    });
  }

  async function itemIds(userId: string, bucketId: string, query = "") {
    const res = await call(
      userId,
      "get",
      `/api/buckets/${bucketId}/items${query}`,
    );
    expect(res.status).toBe(200);
    return (res.body.items as { bookmark: { id: string } }[]).map(
      (i) => i.bookmark.id,
    );
  }

  it("AC-01: 개인 워크스페이스는 사용자당 하나이고, 없던 사용자는 버킷을 만들 때 생긴다", async () => {
    const userId = await newUser();
    await createBucket(userId, "하나");
    await createBucket(userId, "둘");
    expect(
      await prisma.workspace.count({ where: { ownerUserId: userId } }),
    ).toBe(1);
  });

  it("AC-02·03: 만들기는 이름 앞뒤 공백을 지우고, 목록은 최근 업데이트순·이름순·만든 순으로 준다", async () => {
    const userId = await newUser();
    const created = await call(userId, "post", "/api/buckets", {
      title: "  여행  ",
      description: "  ",
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      title: "여행",
      description: null,
      coverArt: null,
      itemCount: 0,
    });
    const brand = await createBucket(userId, "Brand");
    await createBucket(userId, "가나");
    // 같은 이름 허용
    await createBucket(userId, "가나");

    const byUpdated = await call(userId, "get", "/api/buckets");
    expect(byUpdated.body.items[byUpdated.body.items.length - 1].id).toBe(
      created.body.id,
    );
    await call(userId, "patch", `/api/buckets/${brand}`, { coverArt: 3 });
    const touched = await call(userId, "get", "/api/buckets");
    expect(touched.body.items[0]).toMatchObject({ id: brand, coverArt: 3 });

    const byName = await call(userId, "get", "/api/buckets?sort=name");
    expect(byName.body.items.map((b: { title: string }) => b.title)).toEqual([
      "가나",
      "가나",
      "여행",
      "Brand",
    ]);
    const byCreated = await call(userId, "get", "/api/buckets?sort=created");
    expect(byCreated.body.items[3].id).toBe(created.body.id);
  });

  it("AC-03·04: 이름이 비었거나 41자면 400, 설명 201자면 400, 고칠 것이 없으면 400", async () => {
    const userId = await newUser();
    const empty = await call(userId, "post", "/api/buckets", { title: " " });
    expect(empty.status).toBe(400);
    expect(empty.body.message).toBe("버킷 이름은 1~40자로 입력해 주세요.");
    expect(
      (await call(userId, "post", "/api/buckets", { title: "가".repeat(41) }))
        .status,
    ).toBe(400);
    expect(
      (
        await call(userId, "post", "/api/buckets", {
          title: "a",
          description: "a".repeat(201),
        })
      ).status,
    ).toBe(400);
    const id = await createBucket(userId, "a");
    const none = await call(userId, "patch", `/api/buckets/${id}`, {});
    expect(none.status).toBe(400);
    expect(
      (await call(userId, "patch", `/api/buckets/${id}`, { coverArt: 8 }))
        .status,
    ).toBe(400);
    const edited = await call(userId, "patch", `/api/buckets/${id}`, {
      title: "새 이름",
      description: "설명",
      coverArt: null,
    });
    expect(edited.body).toMatchObject({
      title: "새 이름",
      description: "설명",
      coverArt: null,
    });
  });

  it("AC-03: 버킷은 사용자당 200개까지(422)", async () => {
    const userId = await newUser();
    await createBucket(userId, "첫 버킷");
    const workspace = await prisma.workspace.findFirstOrThrow({
      where: { ownerUserId: userId },
    });
    await prisma.bucket.createMany({
      data: Array.from({ length: 199 }, (_, i) => ({
        workspaceId: workspace.id,
        title: `b${i}`,
      })),
    });
    const over = await call(userId, "post", "/api/buckets", { title: "x" });
    expect(over.status).toBe(422);
    expect(over.body.code).toBe("BUCKET_LIMIT");
  });

  it("AC-07·11·12·13: 넣으면 맨 뒤에 붙고, 이미 있으면 건너뛰며, 링크 응답에 버킷이 붙는다", async () => {
    const userId = await newUser();
    const [a, b, c] = [
      await saveLink(userId, "https://bk.example.com/a", "에이"),
      await saveLink(userId, "https://bk.example.com/b", "비"),
      await saveLink(userId, "https://bk.example.com/c", "씨"),
    ];
    const brand = await createBucket(userId, "브랜딩");
    const trip = await createBucket(userId, "여행");

    const first = await add(userId, [brand], [b, a]);
    expect(first.status).toBe(200);
    expect(first.body.results).toEqual([
      { bucketId: brand, addedCount: 2, skippedCount: 0 },
    ]);
    const second = await add(userId, [brand, trip], [a, c]);
    expect(second.body.results).toEqual([
      { bucketId: brand, addedCount: 1, skippedCount: 1 },
      { bucketId: trip, addedCount: 2, skippedCount: 0 },
    ]);
    expect(await itemIds(userId, brand)).toEqual([b, a, c]);
    expect(await itemIds(userId, brand, "?sort=added_desc")).toEqual([c, a, b]);
    expect(await itemIds(userId, brand, "?sort=title")).toEqual([b, c, a]);

    const list = await call(userId, "get", "/api/buckets");
    const counts = Object.fromEntries(
      list.body.items.map((x: { id: string; itemCount: number }) => [
        x.id,
        x.itemCount,
      ]),
    );
    expect(counts).toEqual({ [brand]: 3, [trip]: 2 });

    const links = await call(userId, "get", "/api/bookmarks");
    const linkA = links.body.items.find((x: { id: string }) => x.id === a);
    expect(linkA.buckets).toEqual([
      { id: brand, title: "브랜딩" },
      { id: trip, title: "여행" },
    ]);

    const contains = await call(
      userId,
      "get",
      `/api/buckets?bookmarkIds=${a},${b}`,
    );
    const containsCounts = Object.fromEntries(
      contains.body.items.map((x: { id: string; containsCount: number }) => [
        x.id,
        x.containsCount,
      ]),
    );
    expect(containsCounts).toEqual({ [brand]: 2, [trip]: 1 });
  });

  it("AC-08: 버킷당 링크 500개를 넘게 되면 아무것도 넣지 않는다(422)", async () => {
    const userId = await newUser();
    const bucketId = await createBucket(userId, "가득");
    const fillers = await Promise.all(
      Array.from({ length: 500 }, (_, i) =>
        prisma.bookmark.create({
          data: {
            userId,
            originalUrl: `https://fill.example.com/${i}`,
            normalizedUrl: `https://fill.example.com/${i}`,
          },
          select: { id: true },
        }),
      ),
    );
    await prisma.bucketItem.createMany({
      data: fillers.map((f, i) => ({
        bucketId,
        bookmarkId: f.id,
        position: i,
      })),
    });
    const extra = await saveLink(userId, "https://fill.example.com/extra");
    const over = await add(userId, [bucketId], [extra]);
    expect(over.status).toBe(422);
    expect(over.body.code).toBe("BUCKET_ITEM_LIMIT");
    // 이미 들어 있는 링크만이면 늘지 않으니 성공(건너뜀)
    const again = await add(userId, [bucketId], [fillers[0]!.id]);
    expect(again.body.results[0]).toMatchObject({
      addedCount: 0,
      skippedCount: 1,
    });
  });

  it("AC-09·ADR-018: 버킷에서 빼면 연결만 지워지고 내 링크와 다른 버킷에는 남는다", async () => {
    const userId = await newUser();
    const a = await saveLink(userId, "https://rm.example.com/a");
    const b = await saveLink(userId, "https://rm.example.com/b");
    const one = await createBucket(userId, "하나");
    const two = await createBucket(userId, "둘");
    await add(userId, [one, two], [a, b]);

    const removed = await call(
      userId,
      "post",
      `/api/buckets/${one}/items/remove`,
      {
        bookmarkIds: [a],
      },
    );
    expect(removed.body).toEqual({ removedCount: 1 });
    expect(await itemIds(userId, one)).toEqual([b]);
    expect(await itemIds(userId, two)).toEqual([a, b]);
    expect(
      (await call(userId, "get", "/api/bookmarks")).body.items.map(
        (x: { id: string }) => x.id,
      ),
    ).toContain(a);

    const missing = await call(
      userId,
      "post",
      `/api/buckets/${one}/items/remove`,
      { bookmarkIds: [a, b] },
    );
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe("BUCKET_ITEM_NOT_FOUND");
    expect(await itemIds(userId, one)).toEqual([b]);
  });

  it("ADR-018: 버킷 안에서 보는 링크는 원본이라 제목을 고치면 버킷에도 같은 제목이 보인다", async () => {
    const userId = await newUser();
    const a = await saveLink(userId, "https://src.example.com/a", "처음");
    const bucketId = await createBucket(userId, "원본");
    await add(userId, [bucketId], [a]);
    await call(userId, "patch", `/api/bookmarks/${a}`, { title: "바꾼 제목" });
    const items = await call(userId, "get", `/api/buckets/${bucketId}/items`);
    expect(items.body.items[0].bookmark.displayTitle).toBe("바꾼 제목");
  });

  it("AC-14: 순서를 다시 매기고, 지금 버킷과 다른 목록이면 409", async () => {
    const userId = await newUser();
    const ids = [
      await saveLink(userId, "https://ord.example.com/1"),
      await saveLink(userId, "https://ord.example.com/2"),
      await saveLink(userId, "https://ord.example.com/3"),
    ];
    const bucketId = await createBucket(userId, "순서");
    await add(userId, [bucketId], ids);

    const reordered = [ids[2]!, ids[0]!, ids[1]!];
    const ok = await call(userId, "put", `/api/buckets/${bucketId}/order`, {
      bookmarkIds: reordered,
    });
    expect(ok.status).toBe(204);
    expect(await itemIds(userId, bucketId)).toEqual(reordered);

    const conflict = await call(
      userId,
      "put",
      `/api/buckets/${bucketId}/order`,
      { bookmarkIds: [ids[0]!, ids[1]!] },
    );
    expect(conflict.status).toBe(409);
    expect(conflict.body.code).toBe("BUCKET_ORDER_CONFLICT");
    expect(await itemIds(userId, bucketId)).toEqual(reordered);
  });

  it("AC-15·12: 버킷 메모는 이 버킷에만 저장되고, 비우면 지워지며, 검색에 걸린다", async () => {
    const userId = await newUser();
    const a = await saveLink(userId, "https://memo.example.com/a");
    const b = await saveLink(userId, "https://memo.example.com/b");
    const one = await createBucket(userId, "하나");
    const two = await createBucket(userId, "둘");
    await add(userId, [one, two], [a, b]);

    const saved = await call(
      userId,
      "patch",
      `/api/buckets/${one}/items/${a}`,
      {
        note: "  타이포 참고  ",
      },
    );
    expect(saved.body).toEqual({ bookmarkId: a, note: "타이포 참고" });
    const items = await call(userId, "get", `/api/buckets/${one}/items`);
    expect(items.body.items[0]).toMatchObject({ note: "타이포 참고" });
    const other = await call(userId, "get", `/api/buckets/${two}/items`);
    expect(other.body.items[0].note).toBeNull();
    expect(
      await itemIds(userId, one, "?q=%ED%83%80%EC%9D%B4%ED%8F%AC"),
    ).toEqual([a]);

    const cleared = await call(
      userId,
      "patch",
      `/api/buckets/${one}/items/${a}`,
      { note: " " },
    );
    expect(cleared.body.note).toBeNull();
    const tooLong = await call(
      userId,
      "patch",
      `/api/buckets/${one}/items/${a}`,
      { note: "a".repeat(501) },
    );
    expect(tooLong.status).toBe(400);
    const outside = await saveLink(userId, "https://memo.example.com/c");
    const notIn = await call(
      userId,
      "patch",
      `/api/buckets/${one}/items/${outside}`,
      { note: "x" },
    );
    expect(notIn.status).toBe(404);
    expect(notIn.body.code).toBe("BUCKET_ITEM_NOT_FOUND");
  });

  it("AC-27: 휴지통 링크는 목록·개수에서 빠지고, 복구하면 자리·메모 그대로, 휴지통을 비우면 연결도 지워진다", async () => {
    const userId = await newUser();
    const ids = [
      await saveLink(userId, "https://tr.example.com/1"),
      await saveLink(userId, "https://tr.example.com/2"),
      await saveLink(userId, "https://tr.example.com/3"),
    ];
    const bucketId = await createBucket(userId, "휴지통");
    await add(userId, [bucketId], ids);
    await call(userId, "patch", `/api/buckets/${bucketId}/items/${ids[1]}`, {
      note: "둘째",
    });

    await call(userId, "delete", `/api/bookmarks/${ids[1]}`);
    expect(await itemIds(userId, bucketId)).toEqual([ids[0], ids[2]]);
    const bucket = await call(userId, "get", `/api/buckets/${bucketId}`);
    expect(bucket.body.itemCount).toBe(2);

    // 휴지통이 아닌 링크만으로 순서를 바꿀 수 있다
    const reorder = await call(
      userId,
      "put",
      `/api/buckets/${bucketId}/order`,
      {
        bookmarkIds: [ids[2], ids[0]],
      },
    );
    expect(reorder.status).toBe(204);

    await call(userId, "post", `/api/bookmarks/${ids[1]}/restore`);
    const back = await call(userId, "get", `/api/buckets/${bucketId}/items`);
    expect(
      back.body.items.map((i: { bookmark: { id: string } }) => i.bookmark.id),
    ).toEqual([ids[2], ids[0], ids[1]]);
    expect(back.body.items[2].note).toBe("둘째");

    await call(userId, "delete", `/api/bookmarks/${ids[1]}`);
    await call(userId, "delete", "/api/bookmarks/trash");
    expect(
      await prisma.bucketItem.count({
        where: { bucketId, bookmarkId: ids[1] },
      }),
    ).toBe(0);
  });

  it("AC-05: 버킷을 지우면 연결만 지워지고 링크는 남는다", async () => {
    const userId = await newUser();
    const a = await saveLink(userId, "https://del.example.com/a");
    const bucketId = await createBucket(userId, "지울 버킷");
    await add(userId, [bucketId], [a]);
    expect(
      (await call(userId, "delete", `/api/buckets/${bucketId}`)).status,
    ).toBe(204);
    expect((await call(userId, "get", `/api/buckets/${bucketId}`)).status).toBe(
      404,
    );
    expect(await prisma.bucketItem.count({ where: { bucketId } })).toBe(0);
    expect(await prisma.bookmark.count({ where: { id: a } })).toBe(1);
  });

  it("AC-26: 남의 버킷·남의 링크·휴지통 링크는 404이고 아무것도 바뀌지 않는다", async () => {
    const owner = await newUser();
    const stranger = await newUser();
    const mine = await saveLink(owner, "https://own.example.com/a");
    const trashed = await saveLink(owner, "https://own.example.com/t");
    await call(owner, "delete", `/api/bookmarks/${trashed}`);
    const theirs = await saveLink(stranger, "https://own.example.com/s");
    const bucketId = await createBucket(owner, "내 버킷");

    for (const res of [
      await call(stranger, "get", `/api/buckets/${bucketId}`),
      await call(stranger, "get", `/api/buckets/${bucketId}/items`),
      await call(stranger, "patch", `/api/buckets/${bucketId}`, { title: "x" }),
      await call(stranger, "delete", `/api/buckets/${bucketId}`),
      await add(stranger, [bucketId], [theirs]),
      await call(owner, "get", "/api/buckets/not-a-uuid"),
    ]) {
      expect(res.status).toBe(404);
    }

    const foreign = await add(owner, [bucketId], [mine, theirs]);
    expect(foreign.status).toBe(404);
    expect(foreign.body.code).toBe("BOOKMARK_NOT_FOUND");
    expect((await add(owner, [bucketId], [trashed])).status).toBe(404);
    expect(await prisma.bucketItem.count({ where: { bucketId } })).toBe(0);

    const strangerList = await call(stranger, "get", "/api/buckets");
    expect(strangerList.body.items).toEqual([]);
  });
});
