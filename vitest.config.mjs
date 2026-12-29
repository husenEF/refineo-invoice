import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src/", import.meta.url));

export default defineConfig({
  // The "@*" paths of tsconfig.json.
  resolve: { alias: [{ find: /^@(app|libs)\//, replacement: `${src}$1/` }] },
  // tsconfig.json leaves JSX for Next.js to compile.
  oxc: { jsx: { runtime: "automatic" } },
  test: { include: ["tests/**/*.test.ts"], restoreMocks: true, unstubEnvs: true },
});
