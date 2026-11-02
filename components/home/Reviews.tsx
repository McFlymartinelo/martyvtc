import { Quote, Star } from "lucide-react";
import { Card } from "@/src/aura/react";
import { brand } from "@/config/brand";

const AVIS = [
  {
    quote: "Ponctuel à la minute, voiture impeccable, zéro blabla. C'est exactement ce que je cherche.",
    name: "Camille R.",
    meta: "CDG → 8e",
  },
  {
    quote: "J'ai arrêté les plateformes après deux courses avec lui. Simple, humain, tarif clair.",
    name: "Julien M.",
    meta: "Soirée entreprise",
  },
  {
    quote: "Mise à disposition toute une journée client. Discret, toujours là au bon moment.",
    name: "Sofia K.",
    meta: "À la journée",
  },
];

export function Reviews() {
  return (
    <section className="site-section">
      <div className="site-wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Avis</p>
            <h2 className="display-title mt-3">
              On ne note pas.
              <br />
              On revient.
            </h2>
          </div>
          <div className="flex items-center gap-3 rounded-full border border-line bg-surface px-4 py-2">
            <div className="flex gap-0.5 text-accent" aria-hidden>
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
            <p className="text-sm">
              <span className="font-semibold">{brand.stats.note.toFixed(1)}</span>
              <span className="ml-1.5 muted">note moyenne</span>
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-3 lg:grid-cols-3">
          {AVIS.map((avis) => (
            <Card key={avis.name} className="flex flex-col">
              <Quote className="h-5 w-5 text-accent" aria-hidden />
              <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-[color:var(--aura-ink-2)]">
                « {avis.quote} »
              </blockquote>
              <figcaption className="mt-6 border-t border-line pt-4 text-sm">
                <span className="font-semibold text-paper">{avis.name}</span>
                <span className="ml-2 muted">{avis.meta}</span>
              </figcaption>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
