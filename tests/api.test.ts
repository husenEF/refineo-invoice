import { beforeEach, describe, expect, it, vi } from "vitest";
import { ownerCookie, PASSWORD, request, setUpOwner } from "./helpers";

const db = vi.hoisted(() => ({ findMany: vi.fn(), create: vi.fn() }));
vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    invoice = db;
  },
}));

type Handler = (req: Request) => Promise<Response>;
const routes = import.meta.glob<Record<string, Handler>>("../src/app/api/**/route.ts", {
  eager: true,
});
const route = (name: string) => routes[`../src/app/api/${name}/route.ts`];

const INVOICE = {
  name: "Design work",
  number: "INV100",
  dueDate: "2026-12-31",
  amount: "1500000",
  status: "Unpaid",
};

beforeEach(() => {
  setUpOwner();
  db.findMany.mockReset().mockResolvedValue([{ id: "1", ...INVOICE }]);
  db.create.mockReset().mockImplementation(async ({ data }) => ({ id: "1", ...data }));
});

describe("without a session", () => {
  /** The only handlers anyone may call. */
  const OPEN = ["../src/app/api/auth/sign-in/route.ts", "../src/app/api/auth/sign-out/route.ts"];
  const closed = Object.entries(routes)
    .filter(([file]) => !OPEN.includes(file))
    .flatMap(([file, handlers]) =>
      Object.keys(handlers).map((method) => [method, file, handlers[method]] as const)
    );

  it("finds the handlers to check", () => expect(closed.length).toBeGreaterThanOrEqual(3));

  it.each(closed)("%s %s is refused before the database is asked", async (method, _, handler) => {
    const body = method === "GET" ? undefined : INVOICE;
    expect((await handler(request("/api", { body }))).status).toBe(401);
    const forged = { cookie: "__Host-invoice_session=1.2.3" };
    expect((await handler(request("/api", { body, headers: forged }))).status).toBe(401);
    expect(db.findMany).not.toHaveBeenCalled();
    expect(db.create).not.toHaveBeenCalled();
  });

  it("a session stops working when a setting is missing", async () => {
    const cookie = ownerCookie();
    setUpOwner({ SESSION_SECRET: "" });
    const res = await route("invoices").GET(request("/api/invoices", { headers: { cookie } }));
    expect(res.status).toBe(401);
  });
});

describe("the signed-in owner", () => {
  const post = (body: unknown, headers = {}) =>
    route("invoices").POST(
      request("/api/invoices", { body, headers: { cookie: ownerCookie(), ...headers } })
    );

  it("reads the invoices, and nothing on the way keeps a copy", async () => {
    const res = await route("invoices").GET(
      request("/api/invoices", { headers: { cookie: ownerCookie() } })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(1);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("adds an invoice with the form's fields and no others", async () => {
    const res = await post({ ...INVOICE, id: "mine", createdAt: "2020-01-01", owner: { a: 1 } });
    expect(res.status).toBe(201);
    expect(db.create).toHaveBeenCalledExactlyOnceWith({
      data: { ...INVOICE, amount: 1500000, dueDate: new Date("2026-12-31T00:00:00.000Z") },
    });
  });

  it.each([
    ["no name", { ...INVOICE, name: "" }],
    ["a number of another form", { ...INVOICE, number: "100" }],
    ["an unknown status", { ...INVOICE, status: "Lost" }],
    ["a date that is none", { ...INVOICE, dueDate: "soon" }],
    ["a negative amount", { ...INVOICE, amount: "-1" }],
    ["an endless amount", { ...INVOICE, amount: "Infinity" }],
    ["an object as a field", { ...INVOICE, name: { set: "x" } }],
    ["no JSON", "{"],
  ])("can't add one with %s", async (_, body) => {
    expect((await post(body)).status).toBe(400);
    expect(db.create).not.toHaveBeenCalled();
  });

  it.each([
    ["another site", { origin: "https://evil.example" }],
    ["another site on the same domain", { "sec-fetch-site": "same-site" }],
    ["a sandboxed page", { origin: "null" }],
    ["nowhere", { origin: undefined }],
    ["a form", { "content-type": "text/plain" }],
  ])("a change sent from %s is refused", async (_, headers) => {
    expect((await post(INVOICE, headers)).status).toBe(403);
    expect(db.create).not.toHaveBeenCalled();
  });
});

describe("signing in", () => {
  let count = 0;
  /** Each test from an address of its own: the attempts are counted per address. */
  const visitor = () => {
    const address = `203.0.113.${++count}`;
    return (password: unknown, headers = {}) =>
      route("auth/sign-in").POST(
        request("/api/auth/sign-in", {
          body: { password },
          headers: { "x-forwarded-for": address, ...headers },
        })
      );
  };

  it("gives the owner a session that scripts can't read and that ends", async () => {
    const res = await visitor()(PASSWORD);
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    for (const part of ["Path=/", "Max-Age=43200", "HttpOnly", "Secure", "SameSite=lax"]) {
      expect(cookie).toContain(part);
    }
    const session = await route("auth/session").GET(
      request("/api/auth/session", { headers: { cookie: cookie.split(";")[0] } })
    );
    expect(session.status).toBe(200);
  });

  it("gives a wrong password nothing", async () => {
    const signIn = visitor();
    const wrong = await signIn("wrong password");
    expect(wrong.status).toBe(401);
    expect(wrong.headers.get("set-cookie")).toBeNull();
    for (const password of ["", undefined, { length: 5 }, "x".repeat(201)]) {
      expect((await signIn(password)).status).toBe(400);
    }
  });

  it("stops an address after five wrong passwords, and only that one", async () => {
    const signIn = visitor();
    for (let i = 0; i < 5; i++) expect((await signIn(`guess ${i}`)).status).toBe(401);
    const stopped = await signIn(PASSWORD);
    expect(stopped.status).toBe(429);
    expect(Number(stopped.headers.get("retry-after"))).toBeGreaterThan(800);
    expect((await visitor()(PASSWORD)).status).toBe(200);
  });

  it("counts guesses sent at the same time", async () => {
    const signIn = visitor();
    const statuses = (
      await Promise.all(Array.from({ length: 12 }, (_, i) => signIn(`guess ${i}`)))
    ).map((res) => res.status);
    expect(statuses.filter((status) => status === 401).length).toBeLessThanOrEqual(5);
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(7);
  });

  it("forgets typing mistakes after the right password", async () => {
    const signIn = visitor();
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 4; i++) await signIn("typo");
      expect((await signIn(PASSWORD)).status).toBe(200);
    }
  });

  it("is closed while a setting is missing", async () => {
    setUpOwner({ OWNER_PASSWORD_HASH: "" });
    const res = await visitor()(PASSWORD);
    expect(res.status).toBe(503);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("is refused from another site", async () => {
    expect((await visitor()(PASSWORD, { origin: "https://evil.example" })).status).toBe(403);
  });

  it("ends with signing out", async () => {
    const res = await route("auth/sign-out").POST(request("/api/auth/sign-out", { body: {} }));
    expect(res.headers.get("set-cookie")).toMatch(/^__Host-invoice_session=;.*Max-Age=0/);
  });
});
