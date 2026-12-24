"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { zones } from "@/config/tarifs";
import { parseDateHeureParis, ymdInZone } from "@/lib/dates";
import { chargerUnDevis, convertible, referenceDevis, totalLignes } from "@/lib/devis";
import { envoyerDevisClient } from "@/lib/email";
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

const zoneIds = zones.map((z) => z.id) as [string, ...string[]];
const texte = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const entier = z.coerce.number().int().min(0).max(100000).optional().nullable();

const devisSchema = z
  .object({
    clientId: z.string().optional(),
    nouveauClient: z
      .object({
        name: z.string().trim().min(2, "Nom du client requis."),
        telephone: z.string().trim().max(20).optional(),
        email: z.string().trim().email("E-mail invalide.").optional().or(z.literal("")),
        societe: z.string().trim().max(120).optional(),
      })
      .optional(),
    objet: texte(200),
    dateHeure: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Date et heure invalides.")
      .nullish()
      .or(z.literal("").transform(() => null)),
    typeCourse: z.enum(["ville", "aeroport", "disposition"]),
    zoneDepart: z.enum(zoneIds).nullish(),
    zoneArrivee: z.enum(zoneIds).nullish(),
    depart: texte(300),
    arrivee: texte(300),
    kilometres: entier,
    dureeMinutes: entier,
    nombrePassagers: z.coerce.number().int().min(1).max(60),
    heuresDisposition: entier,
    siegeEnfant: z.boolean(),
    lignes: z
      .array(
        z.object({
          libelle: z.string().trim().min(1, "Chaque ligne a besoin d'un libellé.").max(200),
          quantite: z.coerce.number().min(0.25).max(999),
          prixUnitaireCents: z.coerce.number().int().min(-1000000).max(1000000),
        }),
      )
      .min(1, "Ajoutez au moins une ligne.")
      .max(30),
    validiteJours: z.coerce.number().int().min(1).max(180),
    message: texte(1500),
  })
  .refine((d) => d.clientId || d.nouveauClient, { message: "Choisissez un client.", path: ["clientId"] });

export type DevisInput = z.input<typeof devisSchema>;

async function resoudreClient(d: z.infer<typeof devisSchema>) {
  if (!d.nouveauClient) return d.clientId as string;
  const { name, telephone, email, societe } = d.nouveauClient;
  if (email) {
    const existant = await prisma.user.findUnique({ where: { email } });
    if (existant) return existant.id;
  }
  const cree = await prisma.user.create({
    data: { name, telephone: telephone || null, email: email || null, societe: societe || null, role: "CLIENT" },
  });
  return cree.id;
}

/** Prochain numéro de l'année ; en cas de course entre deux créations, on retente. */
async function creerAvecNumero(data: Omit<Prisma.DevisUncheckedCreateInput, "annee" | "sequence" | "jeton">) {
  const annee = Number(ymdInZone(new Date()).slice(0, 4));
  for (let essai = 0; essai < 5; essai++) {
    const dernier = await prisma.devis.findFirst({ where: { annee }, orderBy: { sequence: "desc" }, select: { sequence: true } });
    try {
      return await prisma.devis.create({
        data: { ...data, annee, sequence: (dernier?.sequence ?? 0) + 1, jeton: randomBytes(24).toString("base64url") },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }
  throw new Error("Numérotation impossible.");
}

export async function enregistrerDevis(id: string | null, input: DevisInput): Promise<ActionResult> {
  await exigerAdmin();
  const parsed = devisSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Données invalides." };
  const d = parsed.data;
  const dateHeure = d.dateHeure ? parseDateHeureParis(d.dateHeure) : null;
  if (dateHeure && Number.isNaN(dateHeure.getTime())) return { ok: false, error: "Date et heure invalides." };

  if (id) {
    const actuel = await prisma.devis.findUnique({ where: { id }, select: { statut: true } });
    if (!actuel) return { ok: false, error: "Devis introuvable." };
    if (actuel.statut === "ACCEPTE" || actuel.statut === "REFUSE")
      return { ok: false, error: "Un devis accepté ou refusé ne se modifie plus. Dupliquez-le." };
  }

  try {
    const userId = await resoudreClient(d);
    const data = {
      userId,
      objet: d.objet,
      dateHeure,
      typeCourse: d.typeCourse,
      zoneDepart: d.zoneDepart ?? null,
      zoneArrivee: d.zoneArrivee ?? null,
      depart: d.depart,
      arrivee: d.arrivee,
      kilometres: d.kilometres ?? null,
      dureeMinutes: d.dureeMinutes ?? null,
      nombrePassagers: d.nombrePassagers,
      heuresDisposition: d.typeCourse === "disposition" ? d.heuresDisposition ?? 3 : null,
      siegeEnfant: d.siegeEnfant,
      lignes: d.lignes,
      totalCents: totalLignes(d.lignes),
      validiteJours: d.validiteJours,
      message: d.message,
    };
    const saved = id ? await prisma.devis.update({ where: { id }, data }) : await creerAvecNumero(data);
    rafraichir();
    return { ok: true, id: saved.id };
  } catch (error) {
    console.error("[admin] enregistrerDevis", error);
    return { ok: false, error: "Enregistrement impossible." };
  }
}

/** Envoi par e-mail, ou simple marquage « envoyé » quand le lien part par SMS / WhatsApp. */
export async function envoyerDevis(id: string, parEmail: boolean): Promise<ActionResult> {
  await exigerAdmin();
  const devis = await chargerUnDevis(id);
  if (!devis) return { ok: false, error: "Devis introuvable." };
  if (devis.statut === "ACCEPTE" || devis.statut === "REFUSE") return { ok: false, error: "Ce devis a déjà une réponse." };
  if (parEmail && !devis.client.email)
    return { ok: false, error: "Ce client n'a pas d'e-mail. Copiez le lien ou envoyez-le par WhatsApp." };

  const envoyeLe = new Date();
  try {
    if (parEmail && devis.client.email) {
      const fin = new Date(envoyeLe.getTime() + devis.validiteJours * 864e5);
      await envoyerDevisClient({
        to: devis.client.email,
        nom: devis.client.name ?? "",
        reference: devis.reference,
        objet: devis.objet,
        totalCents: devis.totalCents,
        validiteLabel: new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(fin),
        lien: `${siteUrl()}/devis/${devis.jeton}`,
        message: devis.message,
      });
    }
    await prisma.devis.update({ where: { id }, data: { statut: "ENVOYE", envoyeLe } });
    rafraichir();
    return { ok: true, id };
  } catch (error) {
    console.error("[admin] envoyerDevis", error);
    return { ok: false, error: "L'envoi a échoué. Réessayez ou copiez le lien." };
  }
}

/** Réponse reçue par téléphone : l'admin marque le devis accepté ou refusé. */
export async function marquerReponse(id: string, accepte: boolean): Promise<ActionResult> {
  await exigerAdmin();
  const devis = await prisma.devis.findUnique({ where: { id }, select: { statut: true } });
  if (!devis) return { ok: false, error: "Devis introuvable." };
  if (devis.statut === "ACCEPTE" && !accepte) {
    const lie = await prisma.devis.findUnique({ where: { id }, select: { reservationId: true } });
    if (lie?.reservationId) return { ok: false, error: "Une course a été créée depuis ce devis : annulez plutôt la course." };
  }
  await prisma.devis.update({ where: { id }, data: { statut: accepte ? "ACCEPTE" : "REFUSE", reponduLe: new Date() } });
  rafraichir();
  return { ok: true, id };
}

/** Rouvre un devis refusé ou accepté (sans course) pour le modifier. */
export async function rouvrirDevis(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const devis = await prisma.devis.findUnique({ where: { id }, select: { reservationId: true } });
  if (!devis) return { ok: false, error: "Devis introuvable." };
  if (devis.reservationId) return { ok: false, error: "Une course existe déjà pour ce devis." };
  await prisma.devis.update({ where: { id }, data: { statut: "BROUILLON", reponduLe: null, envoyeLe: null } });
  rafraichir();
  return { ok: true, id };
}

export async function convertirEnCourse(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const devis = await chargerUnDevis(id);
  if (!devis) return { ok: false, error: "Devis introuvable." };
  if (devis.reservation) return { ok: true, id: devis.reservation.id };
  if (!convertible(devis)) return { ok: false, error: "Il faut un devis accepté avec une date, un départ et une arrivée." };

  try {
    const course = await prisma.$transaction(async (tx) => {
      const c = await tx.reservation.create({
        data: {
          userId: devis.client.id,
          dateHeure: new Date(devis.dateHeure!),
          typeCourse: devis.typeCourse,
          zoneDepart: devis.zoneDepart,
          zoneArrivee: devis.zoneArrivee,
          depart: devis.depart!,
          arrivee: devis.arrivee ?? "Mise à disposition",
          montantEstime: devis.totalCents,
          kilometres: devis.kilometres,
          dureeMinutes: devis.dureeMinutes,
          nombrePassagers: Math.min(8, devis.nombrePassagers),
          heuresDisposition: devis.heuresDisposition,
          siegeEnfant: devis.siegeEnfant,
          statut: "CONFIRMEE",
          source: "devis",
          notesInternes: `Devis ${devis.reference}${devis.objet ? ` · ${devis.objet}` : ""}`,
        },
      });
      await tx.devis.update({ where: { id }, data: { reservationId: c.id } });
      return c;
    });
    rafraichir();
    return { ok: true, id: course.id };
  } catch (error) {
    console.error("[admin] convertirEnCourse", error);
    return { ok: false, error: "Création de la course impossible." };
  }
}

export async function dupliquerDevis(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const src = await prisma.devis.findUnique({ where: { id } });
  if (!src) return { ok: false, error: "Devis introuvable." };
  const copie = await creerAvecNumero({
    userId: src.userId,
    objet: src.objet,
    dateHeure: src.dateHeure,
    typeCourse: src.typeCourse,
    zoneDepart: src.zoneDepart,
    zoneArrivee: src.zoneArrivee,
    depart: src.depart,
    arrivee: src.arrivee,
    kilometres: src.kilometres,
    dureeMinutes: src.dureeMinutes,
    nombrePassagers: src.nombrePassagers,
    heuresDisposition: src.heuresDisposition,
    siegeEnfant: src.siegeEnfant,
    lignes: src.lignes ?? [],
    totalCents: src.totalCents,
    validiteJours: src.validiteJours,
    message: src.message,
  });
  rafraichir();
  return { ok: true, id: copie.id };
}

/** Seuls les brouillons se suppriment : un devis envoyé reste dans l'historique. */
export async function supprimerDevis(id: string): Promise<ActionResult> {
  await exigerAdmin();
  const devis = await prisma.devis.findUnique({ where: { id }, select: { statut: true, annee: true, sequence: true } });
  if (!devis) return { ok: false, error: "Devis introuvable." };
  if (devis.statut !== "BROUILLON")
    return { ok: false, error: `Le devis ${referenceDevis(devis.annee, devis.sequence)} a été envoyé : il reste dans l'historique.` };
  await prisma.devis.delete({ where: { id } });
  rafraichir();
  return { ok: true };
}
