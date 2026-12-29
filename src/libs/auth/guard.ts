import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { isValidSession, SESSION_COOKIE } from "@libs/auth/session";

/** Answers are about one person's data: never kept by a browser or a proxy. */
export const NO_STORE = { "Cache-Control": "no-store" };

export const refuse = (status: number, message: string, headers: Record<string, string> = {}) =>
  NextResponse.json({ message }, { status, headers: { ...NO_STORE, ...headers } });

/** For an API handler: the answer to send when the owner isn't signed in, or null to go on. */
export function refuseUnlessOwner(req: NextRequest): NextResponse | null {
  if (isValidSession(req.cookies.get(SESSION_COOKIE)?.value)) return null;
  return refuse(401, "Please sign in");
}

/**
 * For an API handler that changes something: the answer to send when the request doesn't come from
 * this site's own pages, or null to go on. A browser always says where a POST comes from, and a page
 * can't change that, so a request that doesn't say is refused too. JSON only: another site's form
 * can't send it.
 */
export function refuseCrossSite(req: NextRequest): NextResponse | null {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const origin = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");
  const isJson = /^application\/json\s*(;|$)/i.test(req.headers.get("content-type") ?? "");

  const sameOrigin =
    !!host && !!origin && URL.canParse(origin) && new URL(origin).host === host.toLowerCase();
  if (sameOrigin && isJson && (fetchSite === null || fetchSite === "same-origin")) return null;
  return refuse(403, "This request didn't come from the app");
}

export async function isOwnerSignedIn(): Promise<boolean> {
  return isValidSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** For a page: sends anyone but the signed-in owner to the sign-in page. */
export async function requireOwner(): Promise<void> {
  if (!(await isOwnerSignedIn())) redirect("/sign-in");
}
