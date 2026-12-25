import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/* Tests de calcul, sans base de données : `npm test`. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    // fuseau du serveur de production : les heures de Paris ne doivent pas en dépendre
    env: { TZ: "UTC" },
  },
});
