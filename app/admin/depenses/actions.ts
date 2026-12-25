"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { CATEGORIES, MODES_DEPENSE } from "@/lib/depenses-shared";
import { exigerAdmin } from "@/lib/admin-guard";
import { zonedLocalToUtc } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

const optionnel = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" || v == null ? undefined : v), s.optional());

const depenseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide."),
  categorie: z.enum(Object.keys(CATEGORIES) as [keyof typeof CATEGORIES, ...(keyof typeof CATEGORIES)[]]),
  libelle: z.string().trim().min(2, "Libellé requis.").max(160),
  fournisseur: z.string().trim().max(120).optional().transform((v) => v || null),
  montant: z.coerce.number().positive("Montant requis.").max(100000),
  tvaPourcent: z.coerce.number().min(0).max(20),
  modePaiement: z.enum(Object.keys(MODES_DEPENSE) as [keyof typeof MODES_DEPENSE, ...(keyof typeof MODES_DEPENSE)[]]),
  kilometrage: optionnel(z.coerce.number().int().min(0).max(2_000_000)),
  litres: optionnel(z.coerce.number().positive().max(2000)),
  justificatifId: z.string().trim().max(40).optional().transform((v) => v || null),
});

export type DepenseInput = z.input<typeof depenseSchema>;

function rafraichir() {
  revalidatePath("/admin", "layout");
}

export async function enregistrerDepense(id: string | null, input: DepenseInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = depenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const d = parsed.data;

  const vehicule = d.categorie === "carburant" || d.kilometrage != null ? await prisma.vehicule.findFirst({ where: { actif: true }, orderBy: { createdAt: "asc" }, select: { id: true } }) : null;
  const ancienne = id ? await prisma.depense.findUnique({ where: { id }, select: { justificatifId: true } }) : null;
  if (id && !ancienne) return { ok: false, error: "Dépense introuvable." };

  const data = {
    date: zonedLocalToUtc(`${d.date}T12:00:00`),
    categorie: d.categorie,
    libelle: d.libelle,
    fournisseur: d.fournisseur,
    montantCents: Math.round(d.montant * 100),
    tvaPourcent: d.tvaPourcent,
    modePaiement: d.modePaiement,
    kilometrage: d.kilometrage ?? null,
    litres: d.litres ?? null,
    vehiculeId: vehicule?.id ?? null,
    justificatifId: d.justificatifId,
  };

  try {
    const dep = await prisma.$transaction(async (tx) => {
      const r = id ? await tx.depense.update({ where: { id }, data }) : await tx.depense.create({ data });
      // le justificatif remplacé n'a plus de raison d'être
      if (ancienne?.justificatifId && ancienne.justificatifId !== d.justificatifId) {
        await tx.justificatif.delete({ where: { id: ancienne.justificatifId } }).catch(() => undefined);
      }
      // un plein avec le compteur vaut un relevé kilométrique
      if (vehicule && d.kilometrage != null && !id) {
        await tx.releveKm.create({ data: { vehiculeId: vehicule.id, km: d.kilometrage, date: data.date } });
      }
      return r;
    });
    rafraichir();
    return { ok: true, id: dep.id };
  } catch (error) {
    console.error("[admin] enregistrerDepense", error);
    return { ok: false, error: "Enregistrement impossible (justificatif déjà utilisé ?)." };
  }
}

export async function supprimerDepense(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const d = await prisma.depense.findUnique({ where: { id }, select: { justificatifId: true } });
  if (!d) return { ok: false, error: "Dépense introuvable." };
  await prisma.$transaction([
    prisma.depense.delete({ where: { id } }),
    ...(d.justificatifId ? [prisma.justificatif.delete({ where: { id: d.justificatifId } })] : []),
  ]);
  rafraichir();
  return { ok: true };
}
