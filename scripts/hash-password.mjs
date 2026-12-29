// `npm run hash-password`: asks for the owner's password and prints the two settings the app needs
// to let them in. Nothing is stored or sent, and the password is never shown.
import { randomBytes, scryptSync } from "node:crypto";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";

export const MIN_PASSWORD_LENGTH = 14;

const N = 2 ** 15;
const R = 8;
const P = 3;

/** `scrypt:N:r:p:salt:hash`. No "$" in it: Next.js would expand that in a .env file. */
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32, { N, r: R, p: P, maxmem: 256 * N * R });
  return ["scrypt", N, R, P, salt.toString("base64url"), hash.toString("base64url")].join(":");
}

/** Reads one line; what is typed is not echoed. */
function askHidden(question) {
  const muted = new Writable({ write: (_chunk, _encoding, done) => done() });
  const reader = createInterface({ input: stdin, output: muted, terminal: Boolean(stdin.isTTY) });
  stdout.write(question);
  return new Promise((resolve, reject) => {
    reader.on("SIGINT", () => {
      stdout.write("\n");
      process.exit(130);
    });
    reader.once("error", reject);
    reader.once("line", (line) => {
      reader.close();
      stdout.write("\n");
      resolve(line);
    });
  });
}

async function main() {
  const password = await askHidden(`New password (at least ${MIN_PASSWORD_LENGTH} characters): `);
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Too short: use at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }
  if (stdin.isTTY && (await askHidden("The same password again: ")) !== password) {
    console.error("The two passwords are not the same.");
    process.exit(1);
  }
  console.log("\nAdd these two settings where the app runs, then deploy again:\n");
  console.log(`OWNER_PASSWORD_HASH=${hashPassword(password)}`);
  console.log(`SESSION_SECRET=${randomBytes(32).toString("base64url")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
