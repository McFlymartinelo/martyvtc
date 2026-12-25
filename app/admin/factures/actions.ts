"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { facturation } from "@/config/facturation";
import { tarifs } from "@/config/tarifs";
import { ymdInZone } from "@/lib/dates";
import { envoyerFactureClient } from "@/lib/email";
import { chargerUneFacture, totalLignesFacture, type LigneFacture } from "@/lib/factures";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/utils";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

async function exigerAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("Non autorisé.");
}

function rafraichir() {
  revalidatePath("/admin", "layout");
}

class Refus extends Error {}

/**
 * Crée une pièce avec le numéro suivant de sa série, dans la transaction donnée.
 * La contrainte unique (type, année, séquence) garantit l'absence de doublon ; en cas
 * de collision on rejoue toute la transaction, donc la numérotation reste continue.
 */
async function avecNumero<T>(type: "FACTURE" | "AVOIR", corps: (tx: Prisma.TransactionClient, numero: { annee: number; sequence: number; jeton: string }) => Promise<T>) {
  const annee = Number(ymdInZone(new Date()).slice(0, 4));
  for (let essai = 0; essai < 5; essai++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const dernier = await tx.facture.findFirst({ where: { type, annee }, orderBy: { sequence: "desc" }, select: { sequence: true } });
        return corps(tx, { annee, sequence: (dernier?.sequence ?? 0) + 1, jeton: randomBytes(24).toString("base64url") });
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }
  throw new Error("Numérotation impossible.");
}

const dateCourte = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric" }).format(d);
const heureCourte = (d: Date) => {
  const [h, m] = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(d).split(":");
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
};

const facturerSchema = z.object({
  courseIds: z.array(z.string().min(1)).min(1, "Choisissez au moins une course.").max(200),
  clientNom: z.string().trim().min(2, "Nom du client requis.").max(120),
  clientSociete: z.string().trim().max(120).optional().transform((v) => v || null),
  clientAdresse: z.string().trim().max(400).optional().transform((v) => v || null),
  delaiJours: z.coerce.number().int().min(0).max(90),
  mention: z.string().trim().max(600).optional().transform((v) => v || null),
});

export type FacturerInput = z.input<typeof facturerSchema>;

/** Émet une facture pour une ou plusieurs courses terminées d'un même client. */
export async function facturerCourses(input: FacturerInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = facturerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const d = parsed.data;

  const courses = await prisma.reservation.findMany({
    where: { id: { in: d.courseIds } },
    include: { user: { select: { id: true, email: true } } },
    orderBy: { dateHeure: "asc" },
  });
  if (courses.length !== d.courseIds.length) return { ok: false, error: "Course introuvable." };
  const userId = courses[0].userId;
  if (courses.some((c) => c.userId !== userId)) return { ok: false, error: "Une facture ne concerne qu'un seul client." };
  if (courses.some((c) => c.statut !== "TERMINEE")) return { ok: false, error: "Seules les courses terminées se facturent." };
  if (courses.some((c) => c.montantEstime == null)) return { ok: false, error: "Une course n'a pas de prix." };
  if (courses.some((c) => c.factureId)) return { ok: false, error: "Une de ces courses est déjà facturée." };

  const lignes: LigneFacture[] = courses.map((c) => ({
    libelle: `${facturation.designationCourse}, bon n° ${c.numero}, ${dateCourte(c.dateHeure)} à ${heureCourte(c.dateHeure)} : ${c.depart} → ${c.arrivee}`,
    quantite: 1,
    prixUnitaireCents: c.montantEstime ?? 0,
  }));
  const emiseLe = new Date();
  const mentions = [d.mention, d.clientSociete ? facturation.mentionPro : null].filter(Boolean).join("\n");

  try {
    const facture = await avecNumero("FACTURE", async (tx, numero) => {
      const f = await tx.facture.create({
        data: {
          ...numero,
          type: "FACTURE",
          userId,
          clientNom: d.clientNom,
          clientSociete: d.clientSociete,
          clientAdresse: d.clientAdresse,
          clientEmail: courses[0].user.email,
          lignes,
          totalCents: totalLignesFacture(lignes),
          tvaPourcent: tarifs.tvaPourcent,
          emiseLe,
          echeance: new Date(emiseLe.getTime() + d.delaiJours * 864e5),
          mention: mentions || null,
        },
      });
      // rattachement conditionnel : une course facturée entre-temps fait tout échouer
      const lies = await tx.reservation.updateMany({ where: { id: { in: d.courseIds }, factureId: null }, data: { factureId: f.id } });
      if (lies.count !== d.courseIds.length) throw new Refus("Une de ces courses vient d'être facturée.");
      return f;
    });
    // les coordonnées saisies servent de valeur par défaut pour la prochaine facture
    await prisma.user.update({
      where: { id: userId },
      data: { adresseFacturation: d.clientAdresse, ...(d.clientSociete ? { societe: d.clientSociete } : {}) },
    });
    rafraichir();
    return { ok: true, id: facture.id };
  } catch (error) {
    if (error instanceof Refus) return { ok: false, error: error.message };
    console.error("[admin] facturerCourses", error);
    return { ok: false, error: "Émission de la facture impossible." };
  }
}

export async function envoyerFacture(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const f = await chargerUneFacture(id);
  if (!f) return { ok: false, error: "Facture introuvable." };
  if (!f.clientEmail) return { ok: false, error: "Pas d'e-mail pour ce client : copiez le lien ou imprimez la facture." };
  try {
    await envoyerFactureClient({
      to: f.clientEmail,
      nom: f.clientNom,
      reference: f.reference,
      avoir: f.type === "AVOIR",
      totalCents: f.totalCents,
      resteCents: f.reste,
      echeanceLabel: new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(new Date(f.echeance)),
      lien: `${siteUrl()}/facture/${f.jeton}`,
    });
    await prisma.facture.update({ where: { id }, data: { envoyeLe: new Date() } });
    rafraichir();
    return { ok: true, id };
  } catch (error) {
    console.error("[admin] envoyerFacture", error);
    return { ok: false, error: "L'envoi a échoué. Réessayez ou copiez le lien." };
  }
}

/** Enregistre le solde de chaque course de la facture comme encaissé. */
export async function encaisserFacture(id: string, mode: "carte" | "especes" | "virement" | "cheque"): Promise<ActionResult> {
  await exigerAdmin();
  if (!["carte", "especes", "virement", "cheque"].includes(mode)) return { ok: false, error: "Mode de paiement invalide." };
  const f = await chargerUneFacture(id);
  if (!f) return { ok: false, error: "Facture introuvable." };
  if (f.type === "AVOIR" || f.avoir) return { ok: false, error: "Cette facture est annulée par un avoir." };
  const soldes = f.courses.map((c) => ({ id: c.id, reste: Math.max(0, c.montant - c.paye) })).filter((c) => c.reste > 0);
  if (!soldes.length) return { ok: false, error: "Cette facture est déjà réglée." };
  await prisma.paiement.createMany({
    data: soldes.map((c) => ({ reservationId: c.id, montant: c.reste, statut: "PAYE" as const, mode })),
  });
  rafraichir();
  return { ok: true, id };
}

/**
 * Annule une facture par un avoir du même montant (en négatif). Les courses redeviennent
 * « à facturer » pour pouvoir émettre une facture corrigée.
 */
export async function creerAvoir(id: string, motif: string): Promise<ActionResult> {
  await exigerAdmin();
  const raison = motif.trim().slice(0, 300);
  if (raison.length < 3) return { ok: false, error: "Indiquez le motif de l'avoir." };
  const f = await prisma.facture.findUnique({ where: { id }, include: { avoir: { select: { id: true } } } });
  if (!f) return { ok: false, error: "Facture introuvable." };
  if (f.type === "AVOIR") return { ok: false, error: "On ne fait pas d'avoir sur un avoir." };
  if (f.avoir) return { ok: false, error: "Cette facture a déjà un avoir." };

  const lignes = (Array.isArray(f.lignes) ? (f.lignes as LigneFacture[]) : []).map((l) => ({ ...l, prixUnitaireCents: -Math.abs(l.prixUnitaireCents) }));
  try {
    const avoir = await avecNumero("AVOIR", async (tx, numero) => {
      const a = await tx.facture.create({
        data: {
          ...numero,
          type: "AVOIR",
          userId: f.userId,
          clientNom: f.clientNom,
          clientSociete: f.clientSociete,
          clientAdresse: f.clientAdresse,
          clientEmail: f.clientEmail,
          lignes,
          totalCents: -Math.abs(f.totalCents),
          tvaPourcent: f.tvaPourcent,
          echeance: new Date(),
          mention: `Motif : ${raison}`,
          factureOrigineId: f.id,
        },
      });
      await tx.reservation.updateMany({ where: { factureId: f.id }, data: { factureId: null } });
      return a;
    });
    rafraichir();
    return { ok: true, id: avoir.id };
  } catch (error) {
    console.error("[admin] creerAvoir", error);
    return { ok: false, error: "Création de l'avoir impossible." };
  }
}
