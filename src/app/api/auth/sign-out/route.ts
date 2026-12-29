import { NextRequest, NextResponse } from "next/server";
import { NO_STORE, refuseCrossSite } from "@libs/auth/guard";
import { SESSION_COOKIE, sessionCookieOptions } from "@libs/auth/session";

export async function POST(req: NextRequest) {
  const crossSite = refuseCrossSite(req);
  if (crossSite) return crossSite;

  const res = NextResponse.json({ signedIn: false }, { headers: NO_STORE });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}
