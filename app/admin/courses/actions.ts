"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { StatutReservation } from "@prisma/client";
import { auth } from "@/auth";
import { zones } from "@/config/tarifs";
import { parseDateHeureParis } from "@/lib/dates";
import { encaisserSoldes } from "@/lib/encaissement";
import { prisma } from "@/lib/prisma";
import { annulerCheckoutEnAttente } from "@/lib/stripe";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

async function exigerAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("Non autorisé.");
}

function rafraichir() {
  revalidatePath("/admin", "layout");
}

const zoneIds = zones.map((z) => z.id) as [string, ...string[]];
const texte = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const entier = z.coerce.number().int().min(0).optional().nullable();

const courseSchema = z
  .object({
    clientId: z.string().optional(),
    nouveauClient: z
      .object({
        name: z.string().trim().min(2, "Nom du client requis."),
        telephone: z.string().trim().max(20).optional(),
        email: z.string().trim().email("E-mail invalide.").optional().or(z.literal("")),
      })
      .optional(),
    dateHeure: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Date et heure invalides."),
    typeCourse: z.enum(["ville", "aeroport", "disposition"]),
    zoneDepart: z.enum(zoneIds).optional().nullable(),
    zoneArrivee: z.enum(zoneIds).optional().nullable(),
    depart: z.string().trim().min(2, "Indiquez le départ."),
    arrivee: z.string().trim().min(2, "Indiquez l'arrivée."),
    montantEuros: z.coerce.number().min(0, "Prix invalide.").max(10000),
    kilometres: entier,
    dureeMinutes: entier,
    nombrePassagers: z.coerce.number().int().min(1).max(8),
    nombreBagages: z.coerce.number().int().min(0).max(12),
    numeroVol: texte(12),
    terminal: texte(20),
    heuresDisposition: entier,
    siegeEnfant: z.boolean(),
    statut: z.enum(["EN_ATTENTE", "CONFIRMEE", "TERMINEE", "ANNULEE"]),
    source: z.enum(["site", "tel", "partenaire", "plateforme", "devis"]),
    commentaire: texte(500),
    notesInternes: texte(1000),
  })
  .refine((d) => d.clientId || d.nouveauClient, { message: "Choisissez un client.", path: ["clientId"] });

export type CourseInput = z.input<typeof courseSchema>;

async function resoudreClient(data: z.infer<typeof courseSchema>) {
  if (!data.nouveauClient) return data.clientId as string;
  const { name, telephone, email } = data.nouveauClient;
  if (email) {
    const existant = await prisma.user.findUnique({ where: { email } });
    if (existant) return existant.id;
  }
  const cree = await prisma.user.create({
    data: { name, telephone: telephone || null, email: email || null, role: "CLIENT" },
  });
  return cree.id;
}

export async function enregistrerCourse(id: string | null, input: CourseInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const d = parsed.data;
  const dateHeure = parseDateHeureParis(d.dateHeure);
  if (Number.isNaN(dateHeure.getTime())) return { ok: false, error: "Date et heure invalides." };

  try {
    const userId = await resoudreClient(d);
    const data = {
      userId,
      dateHeure,
      typeCourse: d.typeCourse,
      zoneDepart: d.zoneDepart ?? null,
      zoneArrivee: d.zoneArrivee ?? null,
      depart: d.depart,
      arrivee: d.arrivee,
      montantEstime: Math.round(d.montantEuros * 100),
      kilometres: d.kilometres ?? null,
      dureeMinutes: d.dureeMinutes ?? null,
      nombrePassagers: d.nombrePassagers,
      nombreBagages: d.nombreBagages,
      numeroVol: d.numeroVol,
      terminal: d.terminal,
      heuresDisposition: d.typeCourse === "disposition" ? d.heuresDisposition ?? 3 : null,
      siegeEnfant: d.siegeEnfant,
      statut: d.statut,
      ...(d.statut === "ANNULEE" ? {} : { acompteConserve: false }),
      source: d.source,
      commentaire: d.commentaire,
      notesInternes: d.notesInternes,
    };
    const saved = id
      ? await prisma.reservation.update({ where: { id }, data })
      : await prisma.reservation.create({ data });
    rafraichir();
    return { ok: true, id: saved.id };
  } catch (error) {
    console.error("[admin] enregistrerCourse", error);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

export async function changerStatut(id: string, statut: StatutReservation): Promise<ActionResult> {
  await exigerAdmin();
  try {
    await prisma.reservation.update({ where: { id }, data: { statut, acompteConserve: false } });
    if (statut === "ANNULEE") await annulerCheckoutEnAttente(id);
    rafraichir();
    return { ok: true, id };
  } catch (error) {
    console.error("[admin] changerStatut", error);
    return { ok: false, error: "Course introuvable." };
  }
}

const modes = z.enum(["carte", "especes", "virement"]);

/** Enregistre le solde d'une course réglé hors ligne (à bord ou par virement). */
export async function encaisserSolde(id: string, mode: z.infer<typeof modes>): Promise<ActionResult> {
  await exigerAdmin();
  if (!modes.safeParse(mode).success) return { ok: false, error: "Mode de paiement invalide." };
  const course = await prisma.reservation.findUnique({ where: { id }, select: { id: true } });
  if (!course) return { ok: false, error: "Course introuvable." };
  if (!(await encaisserSoldes({ id }, mode))) return { ok: false, error: "Cette course est déjà soldée." };
  rafraichir();
  return { ok: true, id };
}

/**
 * Règle le sort d'un paiement reçu pour une course annulée : remboursé (hors du site : Stripe, virement,
 * espèces), ou conservé selon les CGV. Aucun argent n'est envoyé d'ici.
 */
export async function reglerAnnulation(id: string, choix: "rembourse" | "conserve"): Promise<ActionResult> {
  await exigerAdmin();
  if (choix !== "rembourse" && choix !== "conserve") return { ok: false, error: "Choix invalide." };
  const aRegler = { statut: "ANNULEE", acompteConserve: false } as const;
  const { count } =
    choix === "rembourse"
      ? await prisma.paiement.updateMany({ where: { reservationId: id, statut: "PAYE", reservation: aRegler }, data: { statut: "REMBOURSE" } })
      : await prisma.reservation.updateMany({ where: { id, ...aRegler, paiements: { some: { statut: "PAYE" } } }, data: { acompteConserve: true } });
  if (!count) return { ok: false, error: "Rien à rembourser sur cette course." };
  rafraichir();
  return { ok: true, id };
}

export async function supprimerCourse(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const enLigne = await prisma.paiement.count({ where: { reservationId: id, mode: "stripe", statut: "PAYE" } });
  if (enLigne > 0) {
    return { ok: false, error: "Un paiement en ligne existe : annulez la course plutôt que de la supprimer." };
  }
  const facturee = await prisma.reservation.count({ where: { id, factureId: { not: null } } });
  if (facturee > 0) return { ok: false, error: "Cette course est facturée : elle ne peut plus être supprimée." };
  try {
    await prisma.reservation.delete({ where: { id } });
    rafraichir();
    return { ok: true };
  } catch {
    return { ok: false, error: "Course introuvable." };
  }
}
