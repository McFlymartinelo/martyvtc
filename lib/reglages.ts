import { unstable_cache } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Electrique } from "@/lib/vehicule-electrique";
import { CLES_GRILLE, REGLAGES_DEFAUT, type Entreprise, type Facturation, type Reglages, type Tarifs } from "@/lib/reglages-shared";

export * from "@/lib/reglages-shared";

export const TAG_REGLAGES = "reglages";

const cents = z.number().int().min(0).max(1_000_000);
const pourcent = z.number().int().min(0).max(100);
const heure = z.number().int().min(0).max(23);

/** Schémas des valeurs stockées : tout est facultatif, une valeur absente ou invalide reprend la valeur par défaut. */
export const tarifsSchema = z
  .object({
    grille: z.record(z.string(), cents),
    prixReservationDefautCents: cents,
    supplementNuitPourcent: pourcent,
    nuitDebutHeure: heure,
    nuitFinHeure: heure,
    siegeEnfantCents: cents,
    dispositionHeureCents: cents,
    dispositionMinimumHeures: z.number().int().min(1).max(12),
    priseEnChargeCents: cents,
    prixKmCents: cents,
    courseMinimumCents: cents,
    attenteHeureCents: cents,
    retourRemisePourcent: z.number().int().min(0).max(50),
  })
  .partial();

export const entrepriseSchema = z.object(
  Object.fromEntries(Object.keys(REGLAGES_DEFAUT.entreprise).map((k) => [k, z.string().trim().max(300)])) as Record<keyof Entreprise, z.ZodString>,
).partial();

export const facturationSchema = z.object({ delaiParticulierJours: z.number().int().min(0).max(60), delaiProJours: z.number().int().min(0).max(60) }).partial();

const prixKwh = z.number().min(0).max(300);
export const electriqueSchema = z.object({
  batterieKwh: z.number().min(20).max(250),
  consoKwh100: z.number().min(10).max(80),
  surconsoHiverPourcent: pourcent,
  puissanceKw: z.number().min(3).max(400),
  rechargeFixeMinutes: z.number().int().min(0).max(60),
  seuilRechargePourcent: pourcent,
  cibleRechargePourcent: z.number().int().min(50).max(100),
  reservePourcent: z.number().int().min(0).max(40),
  prixDomicileCents: prixKwh,
  prixBorneCents: prixKwh,
  partBornePourcent: pourcent,
  retourCourtPourcent: pourcent,
  retourLongPourcent: pourcent,
}).partial();


function fusionnerElectrique(brut: unknown): Electrique {
  const p = electriqueSchema.safeParse(brut);
  return { ...REGLAGES_DEFAUT.electrique, ...(p.success ? p.data : {}) };
}

function fusionnerTarifs(brut: unknown): Tarifs {
  const p = tarifsSchema.safeParse(brut);
  const v = p.success ? p.data : {};
  const grille = { ...REGLAGES_DEFAUT.tarifs.grille };
  for (const k of CLES_GRILLE) if (v.grille?.[k] != null) grille[k] = v.grille[k];
  return { ...REGLAGES_DEFAUT.tarifs, ...v, grille, tvaPourcent: REGLAGES_DEFAUT.tarifs.tvaPourcent };
}

function fusionnerEntreprise(brut: unknown): Entreprise {
  const p = entrepriseSchema.safeParse(brut);
  const v = p.success ? p.data : {};
  const e = { ...REGLAGES_DEFAUT.entreprise };
  // un champ laissé vide reprend la valeur de config/legal.ts
  for (const [k, val] of Object.entries(v) as [keyof Entreprise, string | undefined][]) if (val) e[k] = val;
  return e;
}

function fusionnerFacturation(brut: unknown): Facturation {
  const p = facturationSchema.safeParse(brut);
  return { ...REGLAGES_DEFAUT.facturation, ...(p.success ? p.data : {}) };
}

const lire = unstable_cache(
  async (): Promise<Reglages> => {
    const rows = await prisma.reglage.findMany();
    const val = (cle: string) => rows.find((r) => r.cle === cle)?.valeur;
    return { tarifs: fusionnerTarifs(val("tarifs")), entreprise: fusionnerEntreprise(val("entreprise")), facturation: fusionnerFacturation(val("facturation")), electrique: fusionnerElectrique(val("electrique")) };
  },
  ["reglages-v2"],
  { tags: [TAG_REGLAGES] },
);

/** Réglages en vigueur. Base injoignable (build, panne) : valeurs de config/. */
export async function chargerReglages(): Promise<Reglages> {
  try {
    return await lire();
  } catch (error) {
    console.error("[reglages] lecture impossible, valeurs par défaut", error);
    return REGLAGES_DEFAUT;
  }
}

export async function chargerTarifs() {
  return (await chargerReglages()).tarifs;
}
