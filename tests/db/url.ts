import { existsSync, readFileSync } from "node:fs";

/**
 * Base des tests : TEST_DATABASE_URL, sinon la base de .env.development.local avec le suffixe « _test ».
 * Elle est vidée à chaque test : tout autre nom qu'une base « _test » est refusé.
 */
export function urlBaseDeTest() {
  let brut = process.env.TEST_DATABASE_URL;
  if (!brut && existsSync(".env.development.local")) {
    const dev = readFileSync(".env.development.local", "utf8").match(/^DATABASE_URL=["']?([^"'\r\n]+)/m)?.[1];
    if (dev) {
      const u = new URL(dev);
      u.pathname += "_test";
      // sous Windows, « localhost » ralentit chaque connexion (23 s de tests au lieu de 5)
      if (u.hostname === "localhost") u.hostname = "127.0.0.1";
      brut = u.toString();
    }
  }
  if (!brut) throw new Error("Définissez TEST_DATABASE_URL (base PostgreSQL dont le nom finit par « _test »).");
  if (!new URL(brut).pathname.endsWith("_test")) throw new Error("Refusé : le nom de la base de test doit finir par « _test ».");
  return brut;
}
