import { ShieldCheck } from "lucide-react";
import { Card } from "@/src/aura/react";
import { brand } from "@/config/brand";
import type { Quote } from "@/lib/quote";
import { formatEuros } from "@/lib/utils";

export function QuoteCard({ quote }: { quote: Quote }) {
  const acompte = brand.acomptePourcent < 100;
  const solde = quote.totalCents - quote.aReglerCents;

  return (
    <Card className="lg:sticky lg:top-24">
      <p className="aura-eyebrow">Votre devis</p>
      <p className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] aura-num">
        {formatEuros(quote.totalCents)}
      </p>
      <p className="mt-1 text-sm muted">{quote.label}</p>

      <dl className="mt-5 grid gap-2 border-t border-line pt-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="muted">Base</dt>
          <dd className="tabular-nums">{formatEuros(quote.baseCents)}</dd>
        </div>
        {quote.estNuit ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="muted">Supplément nuit</dt>
            <dd className="tabular-nums">{formatEuros(quote.supplementNuitCents)}</dd>
          </div>
        ) : null}
        {quote.siegeEnfantCents > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="muted">Siège enfant</dt>
            <dd className="tabular-nums">{formatEuros(quote.siegeEnfantCents)}</dd>
          </div>
        ) : null}
      </dl>

      {!brand.paiementAvantCourse ? (
        <div className="mt-5 rounded-2xl border border-line bg-surface-raised p-4 text-sm">
          Paiement directement au chauffeur à la fin de la course.
        </div>
      ) : acompte ? (
        <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-paper">À régler maintenant</p>
            <p className="font-display text-2xl font-semibold tabular-nums text-accent-strong">
              {formatEuros(quote.aReglerCents)}
            </p>
          </div>
          <p className="mt-1 text-xs muted">
            Acompte {brand.acomptePourcent} % · solde de {formatEuros(solde)} au chauffeur.
          </p>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/5 p-4 text-sm">
          Paiement en ligne de {formatEuros(quote.aReglerCents)} à la confirmation.
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
        Prix confirmé à la réservation. Annulation gratuite jusqu&apos;à 4 h avant la prise en charge.
      </p>
    </Card>
  );
}
