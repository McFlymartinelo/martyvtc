import { chargerClientsMini, chargerCourses } from "@/lib/admin-courses";
import { SOURCES, TYPES, aRembourser, dureeCourse, nomClient, resteDu, type CourseDTO } from "@/lib/admin-courses-shared";
import { ajouterJours, ajouterMois, lundiDe } from "@/lib/admin-agenda";
import { heureMinuteParis, ymdInZone, zonedLocalToUtc } from "@/lib/dates";
import { referenceDevis } from "@/lib/devis-shared";
import { ALERTE_REVISION_KM, chargerDocuments, chargerVehicule, etatDocument, prochaineRevision } from "@/lib/depenses";
import { chargerFactures } from "@/lib/factures";
import { prisma } from "@/lib/prisma";
import { chargerReglages } from "@/lib/reglages";
import { planifier } from "@/lib/vehicule-electrique";

export type ATraiter = {
  ton: "rouge" | "laiton";
  texte: string;
  detail?: string;
  courseId?: string;
  href?: string;
};

export type Repartition = { label: string; montant: number }[];

const SEMAINES = 12;

function libelleCourt(iso: string) {
  const d = new Date(iso);
  const jour = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short" }).format(d);
  const [h, m] = heureMinuteParis(d).split(":");
  return `${jour} à ${Number(h)} h${m === "00" ? "" : ` ${m}`}`;
}

function repartir(courses: CourseDTO[], cle: (c: CourseDTO) => string): Repartition {
  const totaux = new Map<string, number>();
  for (const c of courses) totaux.set(cle(c), (totaux.get(cle(c)) ?? 0) + (c.montant ?? 0));
  return Array.from(totaux, ([label, montant]) => ({ label, montant }))
    .filter((r) => r.montant > 0)
    .sort((a, b) => b.montant - a.montant)
    .slice(0, 5);
}

const euros = (cents: number) =>
  (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " €";

export async function getBureauDashboard() {
  const now = new Date();
  const aujourdhui = ymdInZone(now);
  const debutHistorique = ajouterJours(lundiDe(aujourdhui), -7 * (SEMAINES - 1));
  const debutHistoriqueUtc = zonedLocalToUtc(`${debutHistorique}T00:00:00`);

  const [recentes, anciennes, clients, creneaux7j, devisAcceptes] = await Promise.all([
    chargerCourses({ dateHeure: { gte: debutHistoriqueUtc } }),
    // hors fenêtre : seulement ce qui peut encore demander une action
    chargerCourses({
      dateHeure: { lt: debutHistoriqueUtc },
      OR: [
        { statut: { in: ["TERMINEE", "EN_ATTENTE", "CONFIRMEE"] } },
        { statut: "ANNULEE", acompteConserve: false, paiements: { some: { statut: "PAYE" } } },
      ],
    }),
    chargerClientsMini(),
    prisma.disponibilite.count({
      where: {
        estDisponible: true,
        date: { gte: new Date(`${aujourdhui}T00:00:00Z`), lt: new Date(`${ajouterJours(aujourdhui, 7)}T00:00:00Z`) },
      },
    }),
    prisma.devis.findMany({
      where: { statut: "ACCEPTE", reservationId: null },
      select: { id: true, annee: true, sequence: true, totalCents: true, user: { select: { name: true, email: true } } },
      orderBy: { reponduLe: "asc" },
    }),
  ]);

  const jour = (c: CourseDTO) => ymdInZone(new Date(c.dateHeure));
  const passee = (c: CourseDTO) => new Date(c.dateHeure) <= now;
  const actives = recentes.filter((c) => c.statut !== "ANNULEE");

  /* ---- chiffres du mois ---- */
  const mois = aujourdhui.slice(0, 7);
  const moisPrec = ajouterMois(aujourdhui, -1).slice(0, 7);
  const jourDuMois = aujourdhui.slice(8);
  const duMois = actives.filter((c) => jour(c).slice(0, 7) === mois);
  const realisees = duMois.filter(passee);
  const ca = realisees.reduce((s, c) => s + (c.montant ?? 0), 0);
  const prevu = duMois.filter((c) => !passee(c)).reduce((s, c) => s + (c.montant ?? 0), 0);
  // comparaison à date égale : du 1er au même jour du mois précédent
  const caPrec = actives
    .filter((c) => jour(c).slice(0, 7) === moisPrec && jour(c).slice(8) <= jourDuMois)
    .reduce((s, c) => s + (c.montant ?? 0), 0);

  const anciennesTerminees = anciennes.filter((c) => c.statut === "TERMINEE");
  const toutesTerminees = [...anciennesTerminees, ...recentes.filter((c) => c.statut === "TERMINEE")];
  const impayees = toutesTerminees.filter((c) => resteDu(c) > 0).sort((a, b) => a.dateHeure.localeCompare(b.dateHeure));

  const fin7j = ajouterJours(aujourdhui, 7);
  const semaine = actives.filter((c) => !passee(c) && jour(c) < fin7j);

  /* ---- feuille de route et prochaines courses ---- */
  const duJour = actives.filter((c) => jour(c) === aujourdhui);
  const prochaines = actives.filter((c) => jour(c) > aujourdhui).slice(0, 6);

  /* ---- à traiter ---- */
  const aTraiter: ATraiter[] = [];
  for (const c of [...anciennes.filter((c) => c.statut !== "TERMINEE"), ...recentes]) {
    const qui = nomClient(c.client);
    const finCourse = new Date(c.dateHeure).getTime() + dureeCourse(c) * 60000;
    if (aRembourser(c) > 0) {
      aTraiter.push({
        ton: "rouge",
        texte: `À rembourser ${euros(aRembourser(c))} : ${qui}`,
        detail: `bon n° ${c.numero} annulé, course du ${libelleCourt(c.dateHeure)}`,
        courseId: c.id,
      });
    }
    if (c.statut === "EN_ATTENTE" && !passee(c)) {
      aTraiter.push({ ton: "laiton", texte: `Demande à confirmer : ${qui}`, detail: libelleCourt(c.dateHeure), courseId: c.id });
    } else if (c.statut === "EN_ATTENTE") {
      aTraiter.push({ ton: "rouge", texte: `Demande restée sans réponse : ${qui}`, detail: `${libelleCourt(c.dateHeure)}, à refuser ou clôturer`, courseId: c.id });
    } else if (c.statut === "CONFIRMEE" && finCourse < now.getTime()) {
      aTraiter.push({ ton: "laiton", texte: `À clôturer : bon n° ${c.numero}, ${qui}`, detail: `${libelleCourt(c.dateHeure)}, marquer terminée et encaisser`, courseId: c.id });
    } else if (c.statut !== "ANNULEE" && !passee(c)) {
      if (c.montant == null) aTraiter.push({ ton: "laiton", texte: `Prix non renseigné : ${qui}`, detail: libelleCourt(c.dateHeure), courseId: c.id });
      if (c.typeCourse === "aeroport" && !c.numeroVol)
        aTraiter.push({ ton: "laiton", texte: `Numéro de vol manquant : ${qui}`, detail: libelleCourt(c.dateHeure), courseId: c.id });
    }
  }
  // enchaînements trop serrés pour le van électrique
  const { electrique } = await chargerReglages();
  for (const e of planifier(actives.filter((c) => jour(c) >= ajouterJours(aujourdhui, -1)), electrique)) {
    const c = e.conflit && e.debut > now.getTime() ? actives.find((x) => x.id === e.id) : undefined;
    if (!c || !e.conflit) continue;
    aTraiter.push({
      ton: "rouge",
      texte: `Courses trop rapprochées : ${nomClient(c.client)}`,
      detail: `${libelleCourt(c.dateHeure)}, il manque ${e.conflit.minutes} min (retour et recharge compris)`,
      courseId: c.id,
    });
  }
  for (const c of impayees) {
    aTraiter.push({
      ton: "rouge",
      texte: `Impayé ${(resteDu(c) / 100).toLocaleString("fr-FR")} € : ${nomClient(c.client)}`,
      detail: `bon n° ${c.numero}, ${libelleCourt(c.dateHeure)}`,
      courseId: c.id,
    });
  }
  for (const d of devisAcceptes) {
    aTraiter.push({
      ton: "laiton",
      texte: `Devis accepté à convertir : ${d.user.name ?? d.user.email ?? "client"}`,
      detail: `${referenceDevis(d.annee, d.sequence)}, ${(d.totalCents / 100).toLocaleString("fr-FR")} €`,
      href: `/admin/devis/${d.id}`,
    });
  }
  const aFacturer = toutesTerminees.filter((c) => !c.facture && c.montant != null);
  if (aFacturer.length) {
    aTraiter.push({
      ton: "laiton",
      texte: `${aFacturer.length} course${aFacturer.length > 1 ? "s" : ""} terminée${aFacturer.length > 1 ? "s" : ""} à facturer`,
      detail: `${euros(aFacturer.reduce((s, c) => s + (c.montant ?? 0), 0))} au total`,
      href: "/admin/factures",
    });
  }
  const enRetard = (
    await chargerFactures({ type: "FACTURE", avoir: null, echeance: { lt: new Date(now.getTime() - 864e5) } })
  ).filter((f) => f.etat === "EN_RETARD");
  const [documents, vehicule] = await Promise.all([chargerDocuments(), chargerVehicule()]);
  for (const d of documents) {
    const e = etatDocument(d.echeance, now);
    if (!e.alerte || e.jours == null) continue;
    aTraiter.push({
      ton: e.alerte,
      texte: e.jours < 0 ? `${d.nom} : expiré` : `${d.nom} : expire dans ${e.jours} jour${e.jours > 1 ? "s" : ""}`,
      detail: e.jours < 0 ? "à renouveler sans attendre" : "à renouveler",
      href: "/admin/vehicule",
    });
  }
  const rev = vehicule ? prochaineRevision(vehicule, now) : null;
  if (rev && rev.reste <= ALERTE_REVISION_KM) {
    aTraiter.push({
      ton: rev.reste <= 0 ? "rouge" : "laiton",
      texte: rev.reste <= 0 ? `Révision dépassée de ${(-rev.reste).toLocaleString("fr-FR")} km` : `Révision dans ${rev.reste.toLocaleString("fr-FR")} km`,
      detail: vehicule ? `${vehicule.modele}, prendre rendez-vous au garage` : undefined,
      href: "/admin/vehicule",
    });
  }
  for (const f of enRetard) {
    aTraiter.push({
      ton: "rouge",
      texte: `Facture en retard : ${f.reference}, ${f.clientSociete ?? f.clientNom}`,
      detail: `${euros(f.reste)} à relancer`,
      href: `/admin/factures/${f.id}`,
    });
  }
  if (creneaux7j === 0) {
    aTraiter.push({
      ton: "rouge",
      texte: "Aucun créneau ouvert pour les 7 prochains jours",
      detail: "le site ne peut pas prendre de réservation en ligne",
      href: "/admin/calendrier",
    });
  }
  // le rouge d'abord
  aTraiter.sort((a, b) => (a.ton === b.ton ? 0 : a.ton === "rouge" ? -1 : 1));

  /* ---- chiffre d'affaires par semaine (réalisé) ---- */
  const semaines = Array.from({ length: SEMAINES }, (_, i) => {
    const debut = ajouterJours(debutHistorique, i * 7);
    const fin = ajouterJours(debut, 7);
    const lot = actives.filter((c) => passee(c) && jour(c) >= debut && jour(c) < fin);
    return { debut, montant: lot.reduce((s, c) => s + (c.montant ?? 0), 0), courses: lot.length, enCours: i === SEMAINES - 1 };
  });

  /* ---- répartitions sur 90 jours ---- */
  const depuis90 = ajouterJours(aujourdhui, -90);
  const recentes90 = actives.filter((c) => passee(c) && jour(c) >= depuis90);
  const repartitions = {
    types: repartir(recentes90, (c) => TYPES[c.typeCourse] ?? c.typeCourse),
    clients: repartir(recentes90, (c) => nomClient(c.client)),
    sources: repartir(recentes90, (c) => SOURCES[c.source] ?? c.source),
    total: recentes90.reduce((s, c) => s + (c.montant ?? 0), 0),
  };

  return {
    aujourdhui,
    kpis: {
      ca,
      prevu,
      caPrec,
      nbRealisees: realisees.length,
      km: realisees.reduce((s, c) => s + (c.kilometres ?? 0), 0),
      aEncaisser: impayees.reduce((s, c) => s + resteDu(c), 0),
      nbImpayees: impayees.length,
      semaineNb: semaine.length,
      semaineMontant: semaine.reduce((s, c) => s + (c.montant ?? 0), 0),
      creneaux7j,
    },
    duJour,
    prochaines,
    aTraiter,
    semaines,
    repartitions,
    // pour ouvrir la fiche d'une course depuis n'importe quel bloc
    courses: [...anciennes, ...recentes],
    clients,
  };
}

export type BureauDashboard = Awaited<ReturnType<typeof getBureauDashboard>>;
