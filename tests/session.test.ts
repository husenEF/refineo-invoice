import { beforeEach, describe, expect, it } from "vitest";
import { authConfig, type AuthConfig } from "@libs/auth/config";
import { verifyPassword } from "@libs/auth/password";
import { createSession, isValidSession, SESSION_SECONDS } from "@libs/auth/session";
import { PASSWORD, PASSWORD_HASH, setUpOwner } from "./helpers";
import { hashPassword } from "../scripts/hash-password.mjs";

const session = (now?: number) => createSession(authConfig() as AuthConfig, now);

beforeEach(() => setUpOwner());

describe("the password", () => {
  it("is checked against what the hash-password script prints", async () => {
    expect(await verifyPassword(PASSWORD, PASSWORD_HASH)).toBe(true);
    expect(await verifyPassword(`${PASSWORD} `, PASSWORD_HASH)).toBe(false);
  });
});

describe("the settings", () => {
  it.each([
    ["no password hash", { OWNER_PASSWORD_HASH: "" }],
    ["a password instead of its hash", { OWNER_PASSWORD_HASH: PASSWORD }],
    ["no session secret", { SESSION_SECRET: "" }],
    ["a short session secret", { SESSION_SECRET: "x".repeat(31) }],
  ])("with %s, no session is valid", (_, settings) => {
    const token = session();
    setUpOwner(settings);
    expect(authConfig()).toBeNull();
    expect(isValidSession(token)).toBe(false);
  });
});

describe("a session", () => {
  it("is valid until its end, and not after", () => {
    const now = Date.now();
    const token = session(now);
    expect(isValidSession(token, now)).toBe(true);
    expect(isValidSession(token, now + SESSION_SECONDS * 1000 - 1)).toBe(true);
    expect(isValidSession(token, now + SESSION_SECONDS * 1000)).toBe(false);
  });

  it("can't be made up or given a later end", () => {
    const [end, random, signature] = session().split(".");
    expect(isValidSession(`${Number(end) + 1}.${random}.${signature}`)).toBe(false);
    expect(isValidSession(`${end}.${random}.${"A".repeat(43)}`)).toBe(false);
    expect(isValidSession(`${end}.${random}`)).toBe(false);
    expect(isValidSession("")).toBe(false);
    expect(isValidSession(undefined)).toBe(false);
  });

  it("ends when the secret or the password changes", () => {
    const token = session();
    setUpOwner({ SESSION_SECRET: "t".repeat(43) });
    expect(isValidSession(token)).toBe(false);
    setUpOwner({ OWNER_PASSWORD_HASH: hashPassword("another long password") });
    expect(isValidSession(token)).toBe(false);
  });
});
