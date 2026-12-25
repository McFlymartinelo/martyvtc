import type { Metadata } from "next";
import { Suspense } from "react";
import { CreditCard, ShieldCheck, Timer } from "lucide-react";
import { ReservationWizard } from "@/components/reservation/ReservationWizard";
import { Skeleton } from "@/src/aura/react";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Réserver",
  description:
    "Réservez votre VTC en quelques secondes : devis immédiat, créneau en temps réel, paiement sécurisé.",
};

const ARGUMENTS = [
  { icon: Timer, label: "Devis immédiat" },
  { icon: ShieldCheck, label: "Annulation gratuite 4 h avant" },
  { icon: CreditCard, label: "Paiement sécurisé Stripe" },
];

export default function ReservationPage() {
  return (
    <section className="site-section border-t-0">
      <div className="site-wrap">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="eyebrow">Réservation</p>
            <h1 className="display-title mt-3">
              Dites-moi où.
              <br />
              Je m&apos;occupe du reste.
            </h1>
            <p className="lead mt-4">
              Trois étapes, deux minutes. Le prix est affiché avant le paiement, sans surprise.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2 text-xs">
              {ARGUMENTS.map((argument) => (
                <li key={argument.label} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5">
                  <argument.icon className="h-3.5 w-3.5 text-accent" aria-hidden />
                  {argument.label}
                </li>
              ))}
            </ul>
          </div>
          <WhatsAppButton message={`Bonjour ${brand.prenom}, je voudrais un trajet.`} label="Réserver par WhatsApp" />
        </div>

        <div className="mt-8">
          <Suspense
            fallback={
              <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
                <Skeleton className="h-[520px] rounded-[22px]" />
                <Skeleton className="h-64 rounded-[22px]" />
              </div>
            }
          >
            <ReservationWizard />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
