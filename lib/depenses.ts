import type { Prisma } from "@prisma/client";
import { tarifs } from "@/config/tarifs";
import { ajouterMois } from "@/lib/admin-agenda";
import { ymdInZone, zonedLocalToUtc } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { tvaDe, type DepenseDTO, type DocumentDTO, type MoisResultat, type VehiculeDTO } from "@/lib/depenses-shared";

export * from "@/lib/depenses-shared";

const fichier = { select: { id: true, nom: true, type: true } } as const;

type DepenseRow = Prisma.DepenseGetPayload<{ include: { justificatif: typeof fichier } }>;

function depenseToDTO(d: DepenseRow): DepenseDTO {
  return {
    id: d.id,
    date: d.date.toISOString(),
    categorie: d.categorie,
    libelle: d.libelle,
    fournisseur: d.fournisseur,
    montantCents: d.montantCents,
    tvaPourcent: d.tvaPourcent,
    modePaiement: d.modePaiement,
    kilometrage: d.kilometrage,
    litres: d.litres,
    vehiculeId: d.vehiculeId,
    justificatif: d.justificatif,
  };
}

export async function chargerDepenses(where: Prisma.DepenseWhereInput = {}) {
  const rows = await prisma.depense.findMany({ where, include: { justificatif: fichier }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] });
  return rows.map(depenseToDTO);
}

/** Début (UTC) du mois de Paris « AAAA-MM ». */
const debutMois = (mois: string) => zonedLocalToUtc(`${mois}-01T00:00:00`);

/** Résultat simplifié des `n` derniers mois (le mois en cours en dernier). */
export async function resultatMensuel(n = 3): Promise<MoisResultat[]> {
  const courant = ymdInZone(new Date()).slice(0, 7);
  const mois = Array.from({ length: n }, (_, i) => ajouterMois(`${courant}-01`, i - (n - 1)).slice(0, 7));
  const debut = debutMois(mois[0]);
  const fin = debutMois(ajouterMois(`${courant}-01`, 1).slice(0, 7));

  const [courses, depenses] = await Promise.all([
    prisma.reservation.findMany({
      where: { statut: { in: ["TERMINEE", "ANNULEE"] }, dateHeure: { gte: debut, lt: fin } },
      select: { statut: true, dateHeure: true, montantEstime: true, kilometres: true, paiements: { where: { statut: "PAYE" }, select: { montant: true } } },
    }),
    prisma.depense.findMany({ where: { date: { gte: debut, lt: fin } }, select: { date: true, categorie: true, montantCents: true, tvaPourcent: true } }),
  ]);

  return mois.map((m) => {
    const dansMois = (d: Date) => ymdInZone(d).slice(0, 7) === m;
    const cs = courses.filter((c) => dansMois(c.dateHeure));
    // course terminée : son prix ; course annulée : ce qui a été gardé (frais d'annulation)
    const caTtc = cs.reduce((s, c) => s + (c.statut === "TERMINEE" ? c.montantEstime ?? 0 : c.paiements.reduce((a, p) => a + p.montant, 0)), 0);
    const caHt = Math.round(caTtc / (1 + tarifs.tvaPourcent / 100));
    const ds = depenses.filter((d) => dansMois(d.date));
    const parCategorie: Record<string, number> = {};
    let depensesTtc = 0;
    let tvaDeductible = 0;
    for (const d of ds) {
      const tva = tvaDe(d.montantCents, d.tvaPourcent);
      depensesTtc += d.montantCents;
      tvaDeductible += tva;
      parCategorie[d.categorie] = (parCategorie[d.categorie] ?? 0) + d.montantCents - tva;
    }
    const depensesHt = depensesTtc - tvaDeductible;
    return {
      mois: m,
      caTtc,
      caHt,
      courses: cs.filter((c) => c.statut === "TERMINEE").length,
      km: Math.round(cs.filter((c) => c.statut === "TERMINEE").reduce((s, c) => s + (c.kilometres ?? 0), 0)),
      depensesTtc,
      depensesHt,
      tvaDeductible,
      parCategorie,
      resultat: caHt - depensesHt,
      tvaNette: caTtc - caHt - tvaDeductible,
    };
  });
}

/** Le véhicule principal (le premier actif), avec kilométrage, rythme et consommation. */
export async function chargerVehicule(): Promise<VehiculeDTO | null> {
  const v = await prisma.vehicule.findFirst({
    where: { actif: true },
    orderBy: { createdAt: "asc" },
    include: { releves: { orderBy: { date: "desc" }, take: 60 } },
  });
  if (!v) return null;
  const releves = v.releves;
  const dernier = releves[0] ?? null;

  // rythme : écart entre le relevé le plus récent et le plus ancien des 4 derniers mois
  const limite = Date.now() - 120 * 864e5;
  const recents = releves.filter((r) => r.date.getTime() >= limite);
  let rythmeKmJour: number | null = null;
  if (recents.length >= 2) {
    const a = recents[recents.length - 1];
    const b = recents[0];
    const jours = (b.date.getTime() - a.date.getTime()) / 864e5;
    if (jours >= 3 && b.km > a.km) rythmeKmJour = (b.km - a.km) / jours;
  }

  // consommation : litres des pleins après le premier, rapportés aux km parcourus entre eux
  const pleins = await prisma.depense.findMany({
    where: { vehiculeId: v.id, categorie: "carburant", kilometrage: { not: null }, litres: { not: null }, date: { gte: new Date(Date.now() - 180 * 864e5) } },
    orderBy: { kilometrage: "asc" },
    select: { kilometrage: true, litres: true },
  });
  let consommation: number | null = null;
  if (pleins.length >= 2) {
    const km = (pleins[pleins.length - 1].kilometrage ?? 0) - (pleins[0].kilometrage ?? 0);
    const litres = pleins.slice(1).reduce((s, p) => s + (p.litres ?? 0), 0);
    if (km > 50) consommation = Math.round((litres / km) * 1000) / 10;
  }

  return {
    id: v.id,
    modele: v.modele,
    immatriculation: v.immatriculation,
    couleur: v.couleur,
    places: v.places,
    energie: v.energie,
    miseEnCirculation: v.miseEnCirculation?.toISOString() ?? null,
    kmProchaineRevision: v.kmProchaineRevision,
    kmActuel: dernier ? Math.max(...releves.map((r) => r.km)) : null,
    dernierReleve: dernier?.date.toISOString() ?? null,
    rythmeKmJour,
    consommation,
    releves: releves.slice(0, 12).map((r) => ({ id: r.id, date: r.date.toISOString(), km: r.km })),
  };
}

export async function chargerDocuments(): Promise<DocumentDTO[]> {
  const rows = await prisma.documentPro.findMany({ include: { justificatif: fichier }, orderBy: [{ echeance: { sort: "asc", nulls: "last" } }, { nom: "asc" }] });
  return rows.map((d) => ({
    id: d.id,
    nom: d.nom,
    reference: d.reference,
    echeance: d.echeance?.toISOString() ?? null,
    notes: d.notes,
    justificatif: d.justificatif,
  }));
}
