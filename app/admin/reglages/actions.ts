"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { exigerAdmin } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import { CLES_GRILLE, TAG_REGLAGES, electriqueSchema, entrepriseSchema, facturationSchema, tarifsSchema } from "@/lib/reglages";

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
  batterieKwh: "la batterie utile (20 à 250 kWh)",
  consoKwh100: "la consommation (10 à 80 kWh/100 km)",
  surconsoHiverPourcent: "la surconsommation d’hiver (0 à 100 %)",
  puissanceKw: "la puissance de recharge (3 à 400 kW)",
  rechargeFixeMinutes: "le temps de branchement (0 à 60 min)",
  seuilRechargePourcent: "le seuil de recharge (0 à 100 %)",
  cibleRechargePourcent: "le niveau visé à la borne (50 à 100 %)",
  reservePourcent: "la réserve (0 à 40 %)",
  prixDomicileCents: "le prix du kWh à domicile (0 à 3 €)",
  prixBorneCents: "le prix du kWh sur borne (0 à 3 €)",
  partBornePourcent: "la part sur borne (0 à 100 %)",
  retourCourtPourcent: "le retour à vide court (0 à 100 %)",
  retourLongPourcent: "le retour à vide long (0 à 100 %)",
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

export async function enregistrerElectrique(input: unknown): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = electriqueSchema.required().safeParse(input);
  if (!parsed.success) return { ok: false, error: message(parsed.error) };
  await ecrire("electrique", parsed.data);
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
