import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { authConfig, type AuthConfig } from "@libs/auth/config";

/** "__Host-": the browser only takes it over HTTPS, for this exact host and the whole site. */
export const SESSION_COOKIE = "__Host-invoice_session";

/** A session ends 12 hours after signing in, whatever the browser does with the cookie. */
export const SESSION_SECONDS = 12 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

/** The password hash is signed too, so a new password ends every session. */
const sign = (payload: string, { sessionSecret, passwordHash }: AuthConfig) =>
  createHmac("sha256", sessionSecret).update(`session:${payload}:${passwordHash}`).digest();

/** A signed session, `<end>.<random>.<signature>`, ending `SESSION_SECONDS` from now. */
export function createSession(config: AuthConfig, now = Date.now()): string {
  const payload = `${now + SESSION_SECONDS * 1000}.${randomBytes(16).toString("base64url")}`;
  return `${payload}.${sign(payload, config).toString("base64url")}`;
}

/** Whether `token` is a session this app signed that hasn't ended. False without the settings. */
export function isValidSession(token: string | undefined, now = Date.now()): boolean {
  const config = authConfig();
  const [, end, random, signature] = /^(\d{13})\.([\w-]{22})\.([\w-]{43})$/.exec(token ?? "") ?? [];
  if (!config || !signature) return false;

  const given = Buffer.from(signature, "base64url");
  const expected = sign(`${end}.${random}`, config);
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(end) > now;
}
