import { auth } from "@/auth";

/** Vrai si la requête vient de l'administrateur connecté. */
export async function estAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN";
}

/** Pour les actions serveur : lève une erreur si l'appelant n'est pas administrateur. */
export async function exigerAdmin() {
  if (!(await estAdmin())) throw new Error("Non autorisé.");
}
