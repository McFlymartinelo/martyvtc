import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/* Tests avec PostgreSQL, sur une base séparée vidée à chaque test : `npm run test:db`. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/db/**/*.test.ts"],
    globalSetup: ["tests/db/migrer.ts"],
    setupFiles: ["tests/db/setup.ts"],
    env: { TZ: "UTC" },
    // les fichiers partagent la même base
    fileParallelism: false,
  },
});
