import { Car, MapPin, Plane, ShieldCheck, Sparkles } from "lucide-react";
import { brand } from "@/config/brand";
import type { HomeStats } from "@/lib/stats";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { QuickQuote } from "@/components/home/QuickQuote";

export function Hero({ stats }: { stats: HomeStats }) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(70%_100%_at_50%_0%,color-mix(in_oklab,var(--aura-accent)_14%,transparent),transparent_72%)]"
      />
      <div className="site-wrap relative grid gap-10 py-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-start lg:gap-14 lg:py-20">
        <div>
          <p className="eyebrow">
            <MapPin className="h-3.5 w-3.5" /> {brand.contact.zone}
          </p>
          <h1 className="display-hero mt-5 text-paper">
            {brand.headline}
            <span className="mt-2 block text-accent">{brand.headlineAccent}</span>
          </h1>
          <p className="lead mt-6 max-w-xl">{brand.description}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <ButtonLink href="/reservation" size="lg">
              Réserver un trajet
            </ButtonLink>
            <ButtonLink href="/reservation?type=aeroport" variant="outline" size="lg" icon={<Plane className="h-4 w-4" />}>
              Course aéroport
            </ButtonLink>
            <WhatsAppButton />
          </div>

          <ul className="mt-8 flex flex-wrap gap-2 text-xs">
            {[
              { icon: Car, label: "Véhicule premium" },
              { icon: ShieldCheck, label: "Chauffeur professionnel" },
              { icon: Sparkles, label: "Sans plateforme" },
            ].map((item) => (
              <li key={item.label} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[color:var(--aura-ink-2)]">
                <item.icon className="h-3.5 w-3.5 text-accent" aria-hidden />
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:sticky lg:top-24">
          <QuickQuote />
        </div>
      </div>

      <div className="site-wrap pb-12">
        <dl className="grid grid-cols-3 divide-x divide-line rounded-[22px] border border-line bg-surface">
          {[
            { label: "Trajets", value: `${stats.trajets}` },
            { label: "Note", value: stats.note.toFixed(1) },
            { label: "Ponctualité", value: `${stats.ponctualite}%` },
          ].map((item) => (
            <div key={item.label} className="px-4 py-5 text-center sm:px-6">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">{item.label}</dt>
              <dd className="mt-1 font-display text-3xl font-semibold tracking-[-0.04em] aura-num">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
