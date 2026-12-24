import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { expirationDevis, referenceDevis, type DevisDTO, type LigneDevis } from "@/lib/devis-shared";

export * from "@/lib/devis-shared";

const include = {
  user: { select: { id: true, name: true, email: true, telephone: true, societe: true, notesClient: true } },
  reservation: { select: { id: true, numero: true } },
} satisfies Prisma.DevisInclude;

type DevisRow = Prisma.DevisGetPayload<{ include: typeof include }>;

function lireLignes(json: Prisma.JsonValue): LigneDevis[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((l) => {
    if (!l || typeof l !== "object" || Array.isArray(l)) return [];
    const o = l as Record<string, unknown>;
    return [
      {
        libelle: String(o.libelle ?? ""),
        quantite: Number(o.quantite ?? 1) || 1,
        prixUnitaireCents: Math.round(Number(o.prixUnitaireCents ?? 0)) || 0,
      },
    ];
  });
}

export function devisToDTO(d: DevisRow): DevisDTO {
  return {
    id: d.id,
    reference: referenceDevis(d.annee, d.sequence),
    statut: d.statut,
    client: d.user,
    objet: d.objet,
    dateHeure: d.dateHeure?.toISOString() ?? null,
    depart: d.depart,
    arrivee: d.arrivee,
    typeCourse: d.typeCourse,
    zoneDepart: d.zoneDepart,
    zoneArrivee: d.zoneArrivee,
    kilometres: d.kilometres,
    dureeMinutes: d.dureeMinutes,
    nombrePassagers: d.nombrePassagers,
    heuresDisposition: d.heuresDisposition,
    siegeEnfant: d.siegeEnfant,
    lignes: lireLignes(d.lignes),
    totalCents: d.totalCents,
    validiteJours: d.validiteJours,
    message: d.message,
    jeton: d.jeton,
    envoyeLe: d.envoyeLe?.toISOString() ?? null,
    reponduLe: d.reponduLe?.toISOString() ?? null,
    expireLe: expirationDevis(d).toISOString(),
    createdAt: d.createdAt.toISOString(),
    reservation: d.reservation,
  };
}

export async function chargerDevis(where: Prisma.DevisWhereInput = {}) {
  const rows = await prisma.devis.findMany({ where, include, orderBy: [{ annee: "desc" }, { sequence: "desc" }] });
  return rows.map(devisToDTO);
}

export async function chargerUnDevis(id: string) {
  const row = await prisma.devis.findUnique({ where: { id }, include });
  return row ? devisToDTO(row) : null;
}

export async function devisParJeton(jeton: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(jeton)) return null;
  const row = await prisma.devis.findUnique({ where: { jeton }, include });
  return row ? devisToDTO(row) : null;
}
