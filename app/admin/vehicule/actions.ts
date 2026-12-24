"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigerAdmin } from "@/lib/admin-guard";
import { zonedLocalToUtc } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

const optionnel = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" || v == null ? undefined : v), s.optional());
const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide.");

function rafraichir() {
  revalidatePath("/admin", "layout");
}

const vehiculeSchema = z.object({
  modele: z.string().trim().min(2, "Modèle requis.").max(120),
  immatriculation: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Immatriculation requise.")
    .max(20),
  couleur: z.string().trim().max(60).optional().transform((v) => v || null),
  places: z.coerce.number().int().min(1).max(8),
  energie: z.string().trim().max(40).optional().transform((v) => v || null),
  miseEnCirculation: optionnel(jour),
  kmProchaineRevision: optionnel(z.coerce.number().int().min(0).max(2_000_000)),
  kmActuel: optionnel(z.coerce.number().int().min(0).max(2_000_000)),
});

export type VehiculeInput = z.input<typeof vehiculeSchema>;

export async function enregistrerVehicule(id: string | null, input: VehiculeInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = vehiculeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const { kmActuel, miseEnCirculation, ...d } = parsed.data;
  const data = { ...d, kmProchaineRevision: d.kmProchaineRevision ?? null, miseEnCirculation: miseEnCirculation ? zonedLocalToUtc(`${miseEnCirculation}T12:00:00`) : null };
  const v = id ? await prisma.vehicule.update({ where: { id }, data }) : await prisma.vehicule.create({ data });
  if (!id && kmActuel != null) await prisma.releveKm.create({ data: { vehiculeId: v.id, km: kmActuel } });
  rafraichir();
  return { ok: true, id: v.id };
}

export async function releverKm(vehiculeId: string, km: number): Promise<ActionResult> {
  await exigerAdmin();
  if (!Number.isInteger(km) || km < 0 || km > 2_000_000) return { ok: false, error: "Kilométrage invalide." };
  const max = await prisma.releveKm.aggregate({ where: { vehiculeId }, _max: { km: true } });
  if (max._max.km != null && km < max._max.km) {
    return { ok: false, error: `Le compteur affichait déjà ${max._max.km.toLocaleString("fr-FR")} km.` };
  }
  await prisma.releveKm.create({ data: { vehiculeId, km } });
  rafraichir();
  return { ok: true };
}

export async function supprimerReleve(id: string): Promise<ActionResult> {
  await exigerAdmin();
  await prisma.releveKm.delete({ where: { id } }).catch(() => undefined);
  rafraichir();
  return { ok: true };
}

const documentSchema = z.object({
  nom: z.string().trim().min(2, "Nom requis.").max(120),
  reference: z.string().trim().max(120).optional().transform((v) => v || null),
  echeance: optionnel(jour),
  notes: z.string().trim().max(600).optional().transform((v) => v || null),
  justificatifId: z.string().trim().max(40).optional().transform((v) => v || null),
});

export type DocumentInput = z.input<typeof documentSchema>;

export async function enregistrerDocument(id: string | null, input: DocumentInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const d = parsed.data;
  const ancien = id ? await prisma.documentPro.findUnique({ where: { id }, select: { justificatifId: true } }) : null;
  if (id && !ancien) return { ok: false, error: "Document introuvable." };
  const data = { ...d, echeance: d.echeance ? zonedLocalToUtc(`${d.echeance}T12:00:00`) : null };
  try {
    const doc = await prisma.$transaction(async (tx) => {
      const r = id ? await tx.documentPro.update({ where: { id }, data }) : await tx.documentPro.create({ data });
      if (ancien?.justificatifId && ancien.justificatifId !== d.justificatifId) {
        await tx.justificatif.delete({ where: { id: ancien.justificatifId } }).catch(() => undefined);
      }
      return r;
    });
    rafraichir();
    return { ok: true, id: doc.id };
  } catch (error) {
    console.error("[admin] enregistrerDocument", error);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function supprimerDocument(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const d = await prisma.documentPro.findUnique({ where: { id }, select: { justificatifId: true } });
  if (!d) return { ok: false, error: "Document introuvable." };
  await prisma.$transaction([
    prisma.documentPro.delete({ where: { id } }),
    ...(d.justificatifId ? [prisma.justificatif.delete({ where: { id: d.justificatifId } })] : []),
  ]);
  rafraichir();
  return { ok: true };
}

/** Documents habituels d'un VTC, à compléter avec les échéances. */
export async function creerDocumentsTypes(): Promise<ActionResult> {
  await exigerAdmin();
  if (await prisma.documentPro.count()) return { ok: false, error: "Des documents existent déjà." };
  await prisma.documentPro.createMany({
    data: [
      { nom: "Carte professionnelle VTC", notes: "Renouvellement tous les 5 ans" },
      { nom: "Inscription au registre REVTC", notes: "Renouvellement tous les 5 ans" },
      { nom: "Assurance RC circulation & transport de personnes" },
      { nom: "Contrôle technique" },
      { nom: "Visite médicale chauffeur" },
      { nom: "Formation continue (14 h)", notes: "Avant le renouvellement de la carte" },
      { nom: "Vignette VTC (macaron)" },
    ],
  });
  rafraichir();
  return { ok: true };
}
