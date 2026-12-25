import type { Metadata } from "next";
import { AgendaView, type CreneauOuvert } from "@/components/admin/bureau/AgendaView";
import { chargerClientsMini, chargerCourses } from "@/lib/admin-courses";
import { ajouterJours, ajouterMois, grilleMois, lundiDe, ymdValide } from "@/lib/admin-agenda";
import { ymdInZone, zonedLocalToUtc } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Agenda" };
export const dynamic = "force-dynamic";

export default async function AdminAgendaPage({ searchParams }: { searchParams: { d?: string; vue?: string } }) {
  const vue = searchParams.vue === "mois" ? "mois" : "semaine";
  const aujourdhui = ymdInZone(new Date());
  const ref = ymdValide(searchParams.d) ? searchParams.d : aujourdhui;

  const jours = vue === "semaine" ? Array.from({ length: 7 }, (_, i) => ajouterJours(lundiDe(ref), i)) : grilleMois(ref);
  const debut = jours[0];
  const fin = ajouterJours(jours[jours.length - 1], 1);

  const [courses, clients, dispos] = await Promise.all([
    chargerCourses({
      dateHeure: { gte: zonedLocalToUtc(`${debut}T00:00:00`), lt: zonedLocalToUtc(`${fin}T00:00:00`) },
    }),
    chargerClientsMini(),
    prisma.disponibilite.findMany({
      where: { estDisponible: true, date: { gte: new Date(`${debut}T00:00:00Z`), lt: new Date(`${fin}T00:00:00Z`) } },
      select: { date: true, heureDebut: true, heureFin: true },
    }),
  ]);

  const creneaux: CreneauOuvert[] = dispos.map((d) => ({
    jour: d.date.toISOString().slice(0, 10),
    debut: d.heureDebut,
    fin: d.heureFin,
  }));

  const pas = vue === "semaine" ? { prec: ajouterJours(ref, -7), suiv: ajouterJours(ref, 7) } : { prec: ajouterMois(ref, -1), suiv: ajouterMois(ref, 1) };

  return (
    <AgendaView
      vue={vue}
      reference={ref}
      aujourdhui={aujourdhui}
      jours={jours}
      courses={courses}
      clients={clients}
      creneaux={creneaux}
      precedent={pas.prec}
      suivant={pas.suiv}
    />
  );
}
