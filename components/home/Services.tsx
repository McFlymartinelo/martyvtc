import { BadgeCheck, Clock3, HandCoins, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { Card } from "@/src/aura/react";

const ITEMS = [
  {
    icon: Clock3,
    title: "Ponctualité",
    text: "Je pars en avance. Vous n'attendez pas. Vol, train, dîner : on calcule large.",
  },
  {
    icon: Sparkles,
    title: "Confort",
    text: "Véhicule premium, silence, climat, chargeurs. Vous travaillez, vous dormez, vous arrivez.",
  },
  {
    icon: ShieldCheck,
    title: "Discrétion",
    text: "Pas de bavardage forcé, pas de notation. Un professionnel, pas une plateforme.",
  },
];

const STEPS = [
  { icon: Wallet, title: "Vous réservez", text: "Un devis clair, un créneau, un acompte sécurisé." },
  { icon: BadgeCheck, title: "Je confirme", text: "Vous recevez la confirmation et le point de rendez-vous." },
  { icon: HandCoins, title: "Vous montez", text: "Le solde se règle à bord. Aucun frais caché." },
];

export function Services() {
  return (
    <section className="site-section">
      <div className="site-wrap">
        <div className="max-w-2xl">
          <p className="eyebrow">Le service</p>
          <h2 className="display-title mt-3">Trois choses. Rien d&apos;autre.</h2>
          <p className="lead mt-4">
            Pas d&apos;application à installer, pas d&apos;algorithme qui fixe le prix. Un chauffeur, un véhicule,
            une promesse tenue.
          </p>
        </div>

        <div className="mt-10 grid gap-3 md:grid-cols-3">
          {ITEMS.map((item) => (
            <Card key={item.title} className="flex flex-col">
              <span className="aura-row__icon">
                <item.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-5 font-display text-2xl font-semibold tracking-[-0.03em]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed muted">{item.text}</p>
            </Card>
          ))}
        </div>

        <div className="mt-10 rounded-[22px] border border-line bg-surface-raised p-5 sm:p-6">
          <p className="aura-eyebrow">Comment ça marche</p>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
                  <step.icon className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    <span className="mr-1.5 text-accent">{index + 1}.</span>
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
