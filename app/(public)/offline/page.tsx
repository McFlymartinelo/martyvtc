import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/src/aura/react";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <section className="site-section border-t-0">
      <div className="site-wrap max-w-xl text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-surface-raised text-accent">
          <WifiOff className="h-6 w-6" aria-hidden />
        </span>
        <p className="eyebrow mt-6 justify-center">Hors ligne</p>
        <h1 className="display-title mt-2">Vous êtes déconnecté.</h1>
        <p className="lead mx-auto mt-3 max-w-md">
          Cette page n&apos;est pas encore disponible hors connexion. Vérifiez votre réseau, puis réessayez.
        </p>
        <Card className="mt-6 text-sm muted">
          Les pages d&apos;accueil et les informations déjà consultées restent accessibles. La réservation nécessite
          une connexion pour vérifier les créneaux en temps réel.
        </Card>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <ButtonLink href="/">Revenir à l&apos;accueil</ButtonLink>
          <ButtonLink href="/contact" variant="outline">
            Me contacter
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
