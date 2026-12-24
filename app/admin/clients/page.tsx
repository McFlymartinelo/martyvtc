import type { Metadata } from "next";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import Link from "next/link";
import { Mail, Phone, Search, Users } from "lucide-react";
import { Badge, Card, EmptyState } from "@/src/aura/react";
import { formatJourMoisCourt, startOfParisMonth } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/utils";

export const metadata: Metadata = { title: "Clients" };
export const dynamic = "force-dynamic";

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const query = searchParams.q?.trim() ?? "";

  const where = {
    role: "CLIENT" as const,
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { email: { contains: query, mode: "insensitive" as const } },
            { telephone: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [clients, totalClients, nouveauxMois, paiementsPayes] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        reservations: {
          select: {
            dateHeure: true,
            montantEstime: true,
            paiements: { select: { montant: true, statut: true } },
          },
        },
      },
    }),
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.user.count({ where: { role: "CLIENT", createdAt: { gte: startOfParisMonth() } } }),
    prisma.paiement.aggregate({ where: { statut: "PAYE" }, _sum: { montant: true } }),
  ]);

  const totalRegle = paiementsPayes._sum.montant ?? 0;

  return (
    <>
      <PageHead title={<>Les <i>clients</i></>} />
    <div className="b-page">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="display-title mt-2">Clients</h1>
          <p className="mt-2 text-sm muted">Les personnes qui ont créé un compte.</p>
        </div>
        <form action="/admin/clients" method="get" className="flex w-full max-w-sm gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              name="q"
              defaultValue={query}
              placeholder="Nom, e-mail, téléphone…"
              className="aura-input pl-9"
              aria-label="Rechercher un client"
            />
          </div>
          <button type="submit" className="aura-btn aura-btn--outline aura-btn--sm">
            Chercher
          </button>
        </form>
      </div>

      <div className="mt-5 grid grid-cols-3 divide-x divide-line rounded-[22px] border border-line bg-surface">
        {[
          { label: "Clients", value: String(totalClients) },
          { label: "Ce mois", value: String(nouveauxMois) },
          { label: "Réglé", value: formatEuros(totalRegle) },
        ].map((stat) => (
          <div key={stat.label} className="px-3 py-4 text-center sm:px-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] muted">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.04em] tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5">
        {clients.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title={query ? "Aucun client trouvé" : "Aucun client"}
              description={query ? "Essayez un autre nom, e-mail ou numéro." : "Les comptes créés apparaîtront ici."}
              action={
                query ? (
                  <Link href="/admin/clients" className="aura-btn aura-btn--outline aura-btn--sm">
                    Effacer la recherche
                  </Link>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <ul className="grid gap-2">
            {clients.map((client) => {
              const derniere = client.reservations
                .filter((reservation) => reservation.dateHeure <= new Date())
                .sort((a, b) => b.dateHeure.getTime() - a.dateHeure.getTime())[0];
              const regle = client.reservations.reduce(
                (sum, reservation) =>
                  sum +
                  reservation.paiements
                    .filter((paiement) => paiement.statut === "PAYE")
                    .reduce((paymentSum, paiement) => paymentSum + paiement.montant, 0),
                0,
              );
              const initiales = (client.name ?? client.email ?? "?")
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <li key={client.id} className="rounded-[22px] border border-line bg-surface p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-sm font-bold text-accent-strong">
                        {initiales}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-paper">{client.name ?? "Sans nom"}</p>
                        <p className="truncate text-xs muted">{client.email}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs muted">
                          {client.telephone ? (
                            <a href={`tel:${client.telephone}`} className="inline-flex items-center gap-1 hover:text-paper">
                              <Phone className="h-3 w-3" /> {client.telephone}
                            </a>
                          ) : null}
                          <span>{client.reservations.length} trajet{client.reservations.length > 1 ? "s" : ""}</span>
                          {derniere ? <span>dernier {formatJourMoisCourt(derniere.dateHeure)}</span> : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                      <Badge tone="neutral">{formatEuros(regle)} réglés</Badge>
                      <div className="flex gap-1">
                        <a href={`mailto:${client.email}`} className="aura-iconbtn" aria-label={`Écrire à ${client.name ?? client.email}`}>
                          <Mail className="h-4 w-4" />
                        </a>
                        {client.telephone ? (
                          <a href={`tel:${client.telephone}`} className="aura-iconbtn" aria-label={`Appeler ${client.name ?? client.email}`}>
                            <Phone className="h-4 w-4" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
    </>
  );
}
