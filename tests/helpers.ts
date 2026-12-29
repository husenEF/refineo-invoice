/// <reference types="vite/client" />
import { NextRequest } from "next/server";
import { vi } from "vitest";
import { createSession, SESSION_COOKIE } from "@libs/auth/session";
import { authConfig, type AuthConfig } from "@libs/auth/config";
import { hashPassword } from "../scripts/hash-password.mjs";

export const PASSWORD = "correct horse battery";
export const PASSWORD_HASH: string = hashPassword(PASSWORD);

export function setUpOwner(settings: Record<string, string> = {}) {
  vi.stubEnv("OWNER_PASSWORD_HASH", settings.OWNER_PASSWORD_HASH ?? PASSWORD_HASH);
  vi.stubEnv("SESSION_SECRET", settings.SESSION_SECRET ?? "s".repeat(43));
}

/** The Cookie header of the signed-in owner. */
export const ownerCookie = (now?: number) =>
  `${SESSION_COOKIE}=${createSession(authConfig() as AuthConfig, now)}`;

const HOST = "invoices.example";

/** A request as the app's own pages send it; `headers` replace or (undefined) remove some. */
export function request(
  path: string,
  { body, headers = {} }: { body?: unknown; headers?: Record<string, string | undefined> } = {}
) {
  const all: Record<string, string | undefined> = {
    host: HOST,
    ...(body !== undefined && {
      origin: `https://${HOST}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
    }),
    ...headers,
  };
  return new NextRequest(`https://${HOST}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: Object.entries(all).filter((entry): entry is [string, string] => !!entry[1]),
    ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
}
