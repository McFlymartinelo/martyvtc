import { execFileSync } from "node:child_process";
import { urlBaseDeTest } from "./url";

/** Crée la base de test si besoin et y applique les vraies migrations. */
export default function setup() {
  // transmise aux tests, qui ne voient donc jamais la base de .env
  process.env.DATABASE_URL = urlBaseDeTest();
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: process.env,
    stdio: ["ignore", "ignore", "inherit"],
  });
}
