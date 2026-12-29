/**
 * Slows down guessing. The counts live in this server's memory, because the sign-in has to work
 * without a database: they start again when the server restarts, and on a host that runs several
 * copies of the app each copy counts for itself. So this stops one address from trying quickly; what
 * stops a patient or spread-out attacker is a long password.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_ADDRESSES = 10_000;

/** Password checks at the same time: each one takes 32 MB of memory. */
const MAX_PARALLEL = 4;

const attempts = new Map<string, { count: number; endsAt: number }>();
let running = 0;

/** One home or office usually holds a whole IPv6 /64, so that counts as one address. */
const bucketOf = (address: string) =>
  address.includes(":") && !address.includes(".")
    ? address.toLowerCase().split("::")[0].split(":").slice(0, 4).join(":")
    : address;

/** The caller's address, as the host (Vercel, or Next.js itself) reports it. */
export const addressOf = (headers: Headers) =>
  bucketOf(headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown");

/**
 * Counts an attempt, before the password is checked so that parallel guesses count too. Answers how
 * many seconds to wait when there were too many, or 0 to go on.
 */
export function countAttempt(address: string, now = Date.now()): number {
  const seen = attempts.get(address);
  if (seen && seen.endsAt > now) {
    if (seen.count >= MAX_ATTEMPTS) return Math.ceil((seen.endsAt - now) / 1000);
    seen.count += 1;
    return 0;
  }
  attempts.delete(address);
  if (attempts.size >= MAX_ADDRESSES) attempts.delete(attempts.keys().next().value as string);
  attempts.set(address, { count: 1, endsAt: now + WINDOW_MS });
  return 0;
}

/** The right password: earlier typing mistakes no longer count. */
export const clearAttempts = (address: string) => attempts.delete(address);

/** Runs a password check, or answers null when too many are running already. */
export async function withCheckSlot<T>(check: () => Promise<T>): Promise<T | null> {
  if (running >= MAX_PARALLEL) return null;
  running += 1;
  try {
    return await check();
  } finally {
    running -= 1;
  }
}
