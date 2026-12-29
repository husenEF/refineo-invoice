/** Shorter than this and a session signature could be guessed offline. */
const MIN_SECRET_LENGTH = 32;

/** `scrypt:N:r:p:salt:hash`, as `npm run hash-password` prints it. */
const HASH_FORMAT = /^scrypt:\d+:\d+:\d+:[\w-]{22,}:[\w-]{43}$/;

export interface AuthConfig {
  passwordHash: string;
  sessionSecret: string;
}

/**
 * The owner's sign-in settings, or null when one is missing or unusable. Null means nobody can sign
 * in and no session is valid: the app stays closed.
 */
export function authConfig(): AuthConfig | null {
  const passwordHash = process.env.OWNER_PASSWORD_HASH?.trim() ?? "";
  const sessionSecret = process.env.SESSION_SECRET?.trim() ?? "";
  if (!HASH_FORMAT.test(passwordHash) || sessionSecret.length < MIN_SECRET_LENGTH) return null;
  return { passwordHash, sessionSecret };
}
