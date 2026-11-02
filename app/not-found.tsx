import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/ButtonLink";

export default function NotFound() {
  return (
    <main id="contenu" className="flex min-h-svh flex-col">
      <div className="site-wrap flex h-16 items-center">
        <Link href="/" aria-label="Accueil">
          <Logo />
        </Link>
      </div>
      <div className="site-wrap flex flex-1 flex-col items-center justify-center py-16 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent-strong">
          <Compass className="h-6 w-6" aria-hidden />
        </span>
        <p className="eyebrow mt-6 justify-center">Erreur 404</p>
        <h1 className="display-title mt-2">Cette page a pris un autre chemin.</h1>
        <p className="lead mt-3 max-w-md">
          Le lien est peut-être ancien. Revenez à l&apos;accueil ou réservez directement votre trajet.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <ButtonLink href="/">Retour à l&apos;accueil</ButtonLink>
          <ButtonLink href="/reservation" variant="outline">
            Réserver un trajet
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
