import { beforeEach, describe, expect, it, vi } from "vitest";
import { ownerCookie, setUpOwner } from "./helpers";

const browser = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => browser.cookie && { value: browser.cookie } }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
// What the pages show doesn't matter here, and loading it is slow.
vi.mock("../src/app/invoices/list/invoice-list", () => ({ default: () => null }));
vi.mock("../src/app/invoices/add/add-invoice", () => ({ default: () => null }));

const pages = import.meta.glob<{ default: () => Promise<unknown> }>(
  "../src/app/invoices/**/page.tsx",
  { eager: true }
);

beforeEach(() => {
  setUpOwner();
  browser.cookie = undefined;
});

describe.each(Object.entries(pages))("%s", (_, page) => {
  it("sends a visitor to the sign-in page", async () => {
    await expect(page.default()).rejects.toThrow("redirect /sign-in");
    browser.cookie = "1.2.3";
    await expect(page.default()).rejects.toThrow("redirect /sign-in");
  });

  it("opens for the owner", async () => {
    browser.cookie = ownerCookie().split("=")[1];
    await expect(page.default()).resolves.toBeDefined();
  });
});

it("finds the pages to check", () => expect(Object.keys(pages)).toHaveLength(2));
