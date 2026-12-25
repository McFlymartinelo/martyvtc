"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { nomClient } from "@/lib/admin-courses-shared";
import { devisParJeton, statutAffiche } from "@/lib/devis";
import { notifierReponseDevis } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/utils";

export type ReponseResult = { ok: true } | { ok: false; error: string };

/** Réponse du client depuis le lien du devis (sans compte : le jeton fait office de clé). */
export async function repondreDevis(jeton: string, accepte: boolean): Promise<ReponseResult> {
  const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "inconnue";
  if (!rateLimit(`devis:${ip}`, 10, 10 * 60 * 1000).ok) return { ok: false, error: "Trop de tentatives. Réessayez dans quelques minutes." };

  const devis = await devisParJeton(jeton);
  if (!devis) return { ok: false, error: "Devis introuvable." };
  const statut = statutAffiche(devis);
  if (statut === "EXPIRE") return { ok: false, error: "Ce devis a expiré. Contactez-moi pour une nouvelle proposition." };
  if (statut !== "ENVOYE") return { ok: false, error: "Ce devis a déjà reçu une réponse." };

  // mise à jour conditionnelle : deux clics simultanés ne répondent qu'une fois
  const maj = await prisma.devis.updateMany({
    where: { id: devis.id, statut: "ENVOYE" },
    data: { statut: accepte ? "ACCEPTE" : "REFUSE", reponduLe: new Date() },
  });
  if (maj.count === 0) return { ok: false, error: "Ce devis a déjà reçu une réponse." };

  try {
    await notifierReponseDevis({
      reference: devis.reference,
      client: nomClient(devis.client),
      accepte,
      totalCents: devis.totalCents,
      lienAdmin: `${siteUrl()}/admin/devis/${devis.id}`,
    });
  } catch (error) {
    console.error("[devis] notification admin", error);
  }
  revalidatePath(`/devis/${jeton}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
