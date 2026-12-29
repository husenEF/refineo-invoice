"use client";

import type { AuthProvider } from "@refinedev/core";

const post = (path: string, body: object = {}) =>
  fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** What the pages show. The server checks the session itself, on every page and API call. */
export const authProvider: AuthProvider = {
  login: async ({ password }: { password: string }) => {
    const res = await post("/api/auth/sign-in", { password });
    if (res.ok) return { success: true, redirectTo: "/invoices/list" };
    const { message } = await res.json().catch(() => ({ message: "Please try again" }));
    return { success: false, error: { name: "Could not sign in", message } };
  },
  logout: async () => {
    const res = await post("/api/auth/sign-out");
    if (res.ok) return { success: true, redirectTo: "/sign-in" };
    return { success: false, error: { name: "Could not sign out", message: "Please try again" } };
  },
  check: async () => {
    const res = await fetch("/api/auth/session");
    return res.ok ? { authenticated: true } : { authenticated: false, redirectTo: "/sign-in" };
  },
  onError: async (error) =>
    error?.statusCode === 401 ? { logout: true, redirectTo: "/sign-in" } : {},
};
