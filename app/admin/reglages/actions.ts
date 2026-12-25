"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { exigerAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { CLES_GRILLE, TAG_REGLAGES, entrepriseSchema, facturationSchema, tarifsSchema } from "@/lib/reglages";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function ecrire(cle: string, valeur: Prisma.InputJsonValue) {
  await prisma.reglage.upsert({ where: { cle }, create: { cle, valeur }, update: { valeur } });
  revalidateTag(TAG_REGLAGES);
  // pages publiques (tarifs, CGV, mentions) rendues avec les anciennes valeurs
  revalidatePath("/", "layout");
}

const NOMS: Record<string, string> = {
  grille: "un forfait de la grille",
  prixReservationDefautCents: "le prix hors grille",
  supplementNuitPourcent: "le supplément nuit (0 à 100 %)",
  nuitDebutHeure: "l’heure de début de nuit (0 à 23 h)",
  nuitFinHeure: "l’heure de fin de nuit (0 à 23 h)",
  siegeEnfantCents: "le siège enfant",
  dispositionHeureCents: "la mise à disposition",
  dispositionMinimumHeures: "le minimum de mise à disposition (1 à 12 h)",
  priseEnChargeCents: "la prise en charge",
  prixKmCents: "le prix au kilomètre",
  courseMinimumCents: "la course minimum",
  attenteHeureCents: "l’attente",
  retourRemisePourcent: "la remise sur le retour (0 à 50 %)",
  delaiParticulierJours: "le délai particulier (0 à 60 jours)",
  delaiProJours: "le délai professionnel (0 à 60 jours)",
};

const message = (e: { issues: { path: (string | number)[] }[] }) => {
  const cle = String(e.issues[0]?.path[0] ?? "");
  return `Vérifiez ${NOMS[cle] ?? `le champ « ${cle} »`} : valeur manquante ou hors limites.`;
};

export async function enregistrerTarifs(input: unknown): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = tarifsSchema.required().safeParse(input);
  if (!parsed.success) return { ok: false, error: message(parsed.error) };
  const grille = Object.fromEntries(CLES_GRILLE.map((k) => [k, parsed.data.grille[k]]).filter(([, v]) => v != null));
  if (Object.keys(grille).length !== CLES_GRILLE.length) return { ok: false, error: "Un forfait de la grille est vide." };
  await ecrire("tarifs", { ...parsed.data, grille });
  return { ok: true };
}

export async function enregistrerEntreprise(input: unknown): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = entrepriseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: message(parsed.error) };
  await ecrire("entreprise", parsed.data);
  return { ok: true };
}

export async function enregistrerFacturation(input: unknown): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = facturationSchema.required().safeParse(input);
  if (!parsed.success) return { ok: false, error: message(parsed.error) };
  await ecrire("facturation", parsed.data);
  return { ok: true };
}

/** Revient aux tarifs de config/tarifs.ts. */
export async function reinitialiserTarifs(): Promise<ActionResult> {
  await exigerAdmin();
  await prisma.reglage.deleteMany({ where: { cle: "tarifs" } });
  revalidateTag(TAG_REGLAGES);
  revalidatePath("/", "layout");
  return { ok: true };
}
