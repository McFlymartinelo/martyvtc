import type { Prisma } from "@prisma/client";
import { chargerCourses } from "@/lib/admin-courses";
import { prisma } from "@/lib/prisma";
import { etatFacture, referenceFacture, type FactureDTO, type LigneFacture } from "@/lib/factures-shared";

export * from "@/lib/factures-shared";

const refSelect = { id: true, type: true, annee: true, sequence: true } as const;

const include = {
  user: { select: { telephone: true } },
  factureOrigine: { select: refSelect },
  avoir: { select: refSelect },
  reservations: {
    select: {
      id: true,
      numero: true,
      dateHeure: true,
      montantEstime: true,
      paiements: { where: { statut: "PAYE" }, select: { montant: true } },
    },
    orderBy: { dateHeure: "asc" },
  },
} satisfies Prisma.FactureInclude;

type Row = Prisma.FactureGetPayload<{ include: typeof include }>;

function lireLignes(json: Prisma.JsonValue): LigneFacture[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((l) => {
    if (!l || typeof l !== "object" || Array.isArray(l)) return [];
    const o = l as Record<string, unknown>;
    return [{ libelle: String(o.libelle ?? ""), quantite: Number(o.quantite ?? 1) || 1, prixUnitaireCents: Math.round(Number(o.prixUnitaireCents ?? 0)) || 0 }];
  });
}

const ref = (r: { id: string; type: "FACTURE" | "AVOIR"; annee: number; sequence: number } | null) =>
  r ? { id: r.id, reference: referenceFacture(r.type, r.annee, r.sequence) } : null;

function toDTO(f: Row): FactureDTO {
  const courses = f.reservations.map((r) => ({
    id: r.id,
    numero: r.numero,
    dateHeure: r.dateHeure.toISOString(),
    montant: r.montantEstime ?? 0,
    paye: r.paiements.reduce((s, p) => s + p.montant, 0),
  }));
  // le paiement d'une course ne compte pas au-delà de son prix (acompte + solde)
  const paye = courses.reduce((s, c) => s + Math.min(c.paye, c.montant), 0);
  return {
    id: f.id,
    reference: referenceFacture(f.type, f.annee, f.sequence),
    type: f.type,
    userId: f.userId,
    clientNom: f.clientNom,
    clientSociete: f.clientSociete,
    clientAdresse: f.clientAdresse,
    clientEmail: f.clientEmail,
    clientTelephone: f.user.telephone,
    lignes: lireLignes(f.lignes),
    totalCents: f.totalCents,
    tvaPourcent: f.tvaPourcent,
    emiseLe: f.emiseLe.toISOString(),
    echeance: f.echeance.toISOString(),
    mention: f.mention,
    jeton: f.jeton,
    envoyeLe: f.envoyeLe?.toISOString() ?? null,
    origine: ref(f.factureOrigine),
    avoir: ref(f.avoir),
    courses,
    paye,
    reste: f.type === "AVOIR" || f.avoir ? 0 : Math.max(0, f.totalCents - paye),
    etat: etatFacture({ type: f.type, totalCents: f.totalCents, echeance: f.echeance, annulee: !!f.avoir }, paye),
  };
}

export async function chargerFactures(where: Prisma.FactureWhereInput = {}) {
  const rows = await prisma.facture.findMany({ where, include, orderBy: [{ emiseLe: "desc" }, { sequence: "desc" }] });
  return rows.map(toDTO);
}

export async function chargerUneFacture(id: string) {
  const row = await prisma.facture.findUnique({ where: { id }, include });
  return row ? toDTO(row) : null;
}

export async function factureParJeton(jeton: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(jeton)) return null;
  const row = await prisma.facture.findUnique({ where: { jeton }, include });
  return row ? toDTO(row) : null;
}

/** Courses terminées, avec un prix, pas encore facturées. */
export function coursesAFacturer() {
  return chargerCourses({ statut: "TERMINEE", factureId: null, montantEstime: { not: null } });
}
