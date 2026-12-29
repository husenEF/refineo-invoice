import { NextRequest, NextResponse } from "next/server";
import { addressOf, clearAttempts, countAttempt, withCheckSlot } from "@libs/auth/attempts";
import { authConfig } from "@libs/auth/config";
import { NO_STORE, refuse, refuseCrossSite } from "@libs/auth/guard";
import { verifyPassword } from "@libs/auth/password";
import {
  createSession,
  SESSION_COOKIE,
  SESSION_SECONDS,
  sessionCookieOptions,
} from "@libs/auth/session";

const MAX_PASSWORD_LENGTH = 200;

export async function POST(req: NextRequest) {
  const crossSite = refuseCrossSite(req);
  if (crossSite) return crossSite;

  const config = authConfig();
  if (!config) return refuse(503, "Sign-in is not set up yet");

  const body = await req.json().catch(() => null);
  const password: unknown = body?.password;
  if (typeof password !== "string" || !password || password.length > MAX_PASSWORD_LENGTH) {
    return refuse(400, "Enter your password");
  }

  const address = addressOf(req.headers);
  const wait = countAttempt(address);
  if (wait > 0) {
    return refuse(429, `Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes`, {
      "Retry-After": String(wait),
    });
  }

  const correct = await withCheckSlot(() => verifyPassword(password, config.passwordHash));
  if (correct === null) return refuse(429, "Busy, try again in a moment", { "Retry-After": "2" });
  if (!correct) return refuse(401, "That password is not right");

  clearAttempts(address);
  const res = NextResponse.json({ signedIn: true }, { headers: NO_STORE });
  res.cookies.set(SESSION_COOKIE, createSession(config), {
    ...sessionCookieOptions,
    maxAge: SESSION_SECONDS,
  });
  return res;
}
