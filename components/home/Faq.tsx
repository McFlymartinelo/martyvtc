import { Plus } from "lucide-react";

export const QUESTIONS = [
  {
    q: "Comment se passe le paiement ?",
    a: "Un acompte est réglé en ligne par carte bancaire au moment de la réservation. Le solde se règle directement au chauffeur à la fin de la course. Aucun frais caché, aucune commission de plateforme.",
  },
  {
    q: "Puis-je annuler ou modifier mon trajet ?",
    a: "Oui. L'annulation est gratuite jusqu'à 4 heures avant la prise en charge depuis votre espace client. Pour une modification, le plus simple est de m'écrire sur WhatsApp.",
  },
  {
    q: "Comment fonctionne la prise en charge à l'aéroport ?",
    a: "Je suis le vol grâce à votre numéro de vol. La prise en charge est prévue 45 minutes après l'atterrissage, bagages inclus, au point de rendez-vous indiqué dans votre confirmation.",
  },
  {
    q: "Combien de passagers et de bagages ?",
    a: "Jusqu'à 6 passagers. Les bagages standards sont inclus ; pour un volume important (sports, instruments, poussette), précisez-le dans le commentaire de réservation.",
  },
  {
    q: "Puis-je obtenir une facture ?",
    a: "Oui, une facture peut être émise au nom de votre société. Indiquez la raison sociale et le SIRET dans le commentaire, ou demandez-la après la course.",
  },
];

export function Faq() {
  return (
    <section className="site-section">
      <div className="site-wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="eyebrow">Questions</p>
          <h2 className="display-title mt-3">
            Tout ce qu&apos;on me demande
            <br />
            avant de monter.
          </h2>
        </div>
        <div className="grid gap-2">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="group rounded-2xl border border-line bg-surface px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-paper marker:hidden">
                {item.q}
                <Plus className="h-4 w-4 shrink-0 text-accent transition-transform group-open:rotate-45" aria-hidden />
              </summary>
              <p className="mt-3 text-sm leading-relaxed muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
