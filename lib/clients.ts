import { chargerCourses } from "@/lib/admin-courses";
import type { CourseDTO } from "@/lib/admin-courses-shared";
import { chargerDevis } from "@/lib/devis";
import type { DevisDTO } from "@/lib/devis-shared";
import { chargerFactures } from "@/lib/factures";
import type { FactureDTO } from "@/lib/factures-shared";
import { prisma } from "@/lib/prisma";

export type StatsClient = {
  /** courses terminées */
  courses: number;
  /** chiffre d'affaires TTC des courses terminées */
  ca: number;
  /** reste dû sur les courses terminées */
  du: number;
  derniere: string | null;
  prochaine: string | null;
  /** jours moyens entre deux courses terminées */
  frequenceJours: number | null;
};

export type ClientLigne = {
  id: string;
  name: string | null;
  email: string | null;
  telephone: string | null;
  societe: string | null;
  etiquettes: string[];
  createdAt: string;
  stats: StatsClient;
};

export type ClientFiche = ClientLigne & {
  notesClient: string | null;
  adresseHabituelle: string | null;
  adresseFacturation: string | null;
  compteEnLigne: boolean;
  courses: CourseDTO[];
  devis: DevisDTO[];
  factures: FactureDTO[];
  journal: { id: string; texte: string; date: string }[];
};

type CourseStat = { statut: string; dateHeure: Date; montant: number; paye: number };

function statsDe(cs: CourseStat[], now = Date.now()): StatsClient {
  const terminees = cs.filter((c) => c.statut === "TERMINEE").sort((a, b) => a.dateHeure.getTime() - b.dateHeure.getTime());
  const avenir = cs
    .filter((c) => (c.statut === "CONFIRMEE" || c.statut === "EN_ATTENTE") && c.dateHeure.getTime() > now)
    .sort((a, b) => a.dateHeure.getTime() - b.dateHeure.getTime());
  const premier = terminees[0];
  const dernier = terminees[terminees.length - 1];
  return {
    courses: terminees.length,
    ca: terminees.reduce((s, c) => s + c.montant, 0),
    du: terminees.reduce((s, c) => s + Math.max(0, c.montant - c.paye), 0),
    derniere: dernier?.dateHeure.toISOString() ?? null,
    prochaine: avenir[0]?.dateHeure.toISOString() ?? null,
    frequenceJours:
      terminees.length > 1 ? Math.max(1, Math.round((dernier.dateHeure.getTime() - premier.dateHeure.getTime()) / 864e5 / (terminees.length - 1))) : null,
  };
}

/** Tous les clients avec leurs indicateurs, du plus gros chiffre d'affaires au plus petit. */
export async function chargerClients(): Promise<ClientLigne[]> {
  const users = await prisma.user.findMany({
    where: { role: "CLIENT" },
    select: {
      id: true,
      name: true,
      email: true,
      telephone: true,
      societe: true,
      etiquettes: true,
      createdAt: true,
      reservations: {
        select: { statut: true, dateHeure: true, montantEstime: true, paiements: { where: { statut: "PAYE" }, select: { montant: true } } },
      },
    },
  });
  return users
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      telephone: u.telephone,
      societe: u.societe,
      etiquettes: u.etiquettes,
      createdAt: u.createdAt.toISOString(),
      stats: statsDe(
        u.reservations.map((r) => ({ statut: r.statut, dateHeure: r.dateHeure, montant: r.montantEstime ?? 0, paye: r.paiements.reduce((s, p) => s + p.montant, 0) })),
      ),
    }))
    .sort((a, b) => b.stats.ca - a.stats.ca || (a.name ?? "").localeCompare(b.name ?? ""));
}

export async function chargerFicheClient(id: string): Promise<ClientFiche | null> {
  const u = await prisma.user.findFirst({
    where: { id, role: "CLIENT" },
    select: {
      id: true,
      name: true,
      email: true,
      telephone: true,
      societe: true,
      etiquettes: true,
      createdAt: true,
      notesClient: true,
      adresseHabituelle: true,
      adresseFacturation: true,
      motDePasseHash: true,
      notesJournal: { orderBy: { createdAt: "desc" }, take: 100 },
    },
  });
  if (!u) return null;
  const [courses, devis, factures] = await Promise.all([chargerCourses({ userId: id }), chargerDevis({ userId: id }), chargerFactures({ userId: id })]);
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    telephone: u.telephone,
    societe: u.societe,
    etiquettes: u.etiquettes,
    createdAt: u.createdAt.toISOString(),
    notesClient: u.notesClient,
    adresseHabituelle: u.adresseHabituelle,
    adresseFacturation: u.adresseFacturation,
    compteEnLigne: !!u.motDePasseHash,
    stats: statsDe(courses.map((c) => ({ statut: c.statut, dateHeure: new Date(c.dateHeure), montant: c.montant ?? 0, paye: c.paye }))),
    courses: courses.slice().reverse(),
    devis,
    factures,
    journal: u.notesJournal.map((n) => ({ id: n.id, texte: n.texte, date: n.createdAt.toISOString() })),
  };
}


