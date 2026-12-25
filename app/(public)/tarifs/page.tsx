import type { Metadata } from "next";
import { Check, Info } from "lucide-react";
import { Card } from "@/src/aura/react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { brand } from "@/config/brand";
import { tarifs, zones, type ZoneId } from "@/config/tarifs";
import { chargerTarifs, prixAppel, type Tarifs } from "@/lib/reglages";
import { formatEuros } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tarifs",
  description:
    "Tarifs clairs pour vos courses VTC à Paris, en banlieue et vers les aéroports CDG, Orly et Beauvais. Aucun frais caché.",
};

function prixEntre(t: Tarifs, a: ZoneId, b: ZoneId) {
  return t.grille[[a, b].sort().join("-")];
}

export default async function TarifsPage() {
  const t = await chargerTarifs();
  const appel = prixAppel(t);
  const extras = tarifs.extras.map((extra) => {
    const nom = extra.nom.toLowerCase();
    if (nom.includes("nuit")) return { nom: `Supplément nuit (${t.nuitDebutHeure}h–${t.nuitFinHeure}h)`, valeur: `+${t.supplementNuitPourcent}%` };
    if (nom.includes("siège") && t.siegeEnfantCents) return { nom: extra.nom, valeur: formatEuros(t.siegeEnfantCents) };
    return extra;
  });
  return (
    <>
      <section className="site-section border-t-0">
        <div className="site-wrap">
          <p className="eyebrow">Tarifs</p>
          <h1 className="display-title mt-3 max-w-3xl">
            Clair.
            <br />
            Sans algorithme.
          </h1>
          <p className="lead mt-5 max-w-2xl">
            Le prix est calculé à partir de la grille ci-dessous, puis confirmé avant paiement. Pas de majoration
            surprise à l&apos;arrivée.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/reservation">Réserver un trajet</ButtonLink>
            <WhatsAppButton />
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <div className="grid gap-3 lg:grid-cols-3">
            {tarifs.courses.map((course) => (
              <Card key={course.id} className="flex flex-col">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] muted">{course.unite}</p>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em]">{course.nom}</h2>
                <p className="mt-4 font-display text-4xl font-semibold tracking-[-0.04em] aura-num">
                  {Math.round(appel[course.id] / 100)}
                  <span className="ml-1 text-xl muted">€</span>
                </p>
                <p className="mt-2 text-sm leading-relaxed muted">{course.description}</p>
                <ul className="mt-5 grid flex-1 gap-2 text-sm">
                  {course.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2 text-[color:var(--aura-ink-2)]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                      {detail}
                    </li>
                  ))}
                </ul>
                <ButtonLink href={`/reservation?type=${course.id}`} variant="outline" size="sm" className="mt-6 w-full">
                  Réserver
                </ButtonLink>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <div className="max-w-2xl">
            <p className="eyebrow">Grille</p>
            <h2 className="display-title mt-3">Trajets forfaitaires</h2>
            <p className="lead mt-4">{tarifs.mention}</p>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {zones.map((origin) => (
              <Card key={origin.id} flush className="overflow-hidden">
                <div className="border-b border-line bg-surface-raised px-5 py-4">
                  <p className="font-display text-lg font-semibold tracking-[-0.02em]">{origin.label}</p>
                  <p className="text-xs muted">{origin.hint}</p>
                </div>
                <ul className="divide-y divide-line">
                  {zones.map((destination) => {
                    const prix = prixEntre(t, origin.id, destination.id);
                    if (!prix) return null;
                    return (
                      <li key={destination.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                        <span className="text-[color:var(--aura-ink-2)]">
                          {destination.id === origin.id ? `${destination.label} (aller simple)` : destination.label}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">{formatEuros(prix)}</span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div>
            <p className="eyebrow">Options</p>
            <h2 className="display-title mt-3">Ce qui peut bouger</h2>
            <p className="lead mt-4">
              Deux options seulement. Tout le reste est déjà compris dans le tarif affiché.
            </p>
          </div>
          <Card>
            <ul className="divide-y divide-line">
              {extras.map((extra) => (
                <li key={extra.nom} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <span className="text-sm text-[color:var(--aura-ink-2)]">{extra.nom}</span>
                  <span className="shrink-0 text-sm font-semibold">{extra.valeur}</span>
                </li>
              ))}
              <li className="flex items-start justify-between gap-4 py-3 last:pb-0">
                <span className="text-sm text-[color:var(--aura-ink-2)]">Acompte en ligne</span>
                <span className="shrink-0 text-sm font-semibold">{brand.acomptePourcent} %</span>
              </li>
            </ul>
            <p className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-surface-raised p-3 text-xs leading-relaxed muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
              Supplément nuit de {t.nuitDebutHeure} h à {t.nuitFinHeure} h. Le solde se règle au chauffeur à la fin
              de la course.
            </p>
          </Card>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap flex flex-col items-start justify-between gap-6 rounded-[28px] border border-line-strong bg-surface p-6 sm:p-10 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Un doute ?</p>
            <h2 className="display-title mt-3">Un trajet sort de la grille ?</h2>
            <p className="lead mt-3 max-w-xl">Écrivez-moi avec les adresses, je vous réponds avec un prix fixe.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/reservation">Réserver</ButtonLink>
            <WhatsAppButton message="Bonjour Marty, j'ai un trajet hors grille tarifaire." />
          </div>
        </div>
      </section>
    </>
  );
}
