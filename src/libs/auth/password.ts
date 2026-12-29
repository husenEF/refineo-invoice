import { scrypt, timingSafeEqual } from "node:crypto";

/** Most memory one check may take; a hash asking for more is refused, not run. */
const MAX_MEMORY = 128 * 1024 * 1024;

/** Whether `password` is the one `passwordHash` was made from (scripts/hash-password.mjs). */
export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const [, n, r, p, salt, hash] = passwordHash.split(":");
  const expected = Buffer.from(hash, "base64url");
  const options = { N: Number(n), r: Number(r), p: Number(p), maxmem: MAX_MEMORY };

  return new Promise((resolve, reject) => {
    scrypt(password, Buffer.from(salt, "base64url"), expected.length, options, (error, actual) => {
      if (error) reject(error);
      else resolve(timingSafeEqual(actual, expected));
    });
  });
}
