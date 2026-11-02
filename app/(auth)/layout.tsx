import Link from "next/link";
import { ArrowLeft, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { brand } from "@/config/brand";

const ARGUMENTS = [
  { icon: Timer, text: "Réservation en deux minutes" },
  { icon: ShieldCheck, text: "Paiement sécurisé par Stripe" },
  { icon: Sparkles, text: "Chauffeur unique, pas de plateforme" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[1fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_80%_at_20%_0%,color-mix(in_oklab,var(--aura-accent)_16%,transparent),transparent_66%)]"
        />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative max-w-md">
          <p className="eyebrow">{brand.contact.zone}</p>
          <h1 className="display-title mt-4">
            Votre accès
            <br />
            chauffeur.
          </h1>
          <p className="lead mt-4">{brand.description}</p>
          <ul className="mt-8 grid gap-3">
            {ARGUMENTS.map((argument) => (
              <li key={argument.text} className="flex items-center gap-3 text-sm text-[color:var(--aura-ink-2)]">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent-strong">
                  <argument.icon className="h-4 w-4" aria-hidden />
                </span>
                {argument.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs muted">
          © {new Date().getFullYear()} {brand.legalName}
        </p>
      </aside>

      <div className="flex min-h-svh flex-col">
        <header className="flex h-16 items-center justify-between px-5 lg:hidden">
          <Link href="/" aria-label={`${brand.name} — accueil`}>
            <Logo />
          </Link>
          <Link href="/" className="aura-iconbtn" aria-label="Retour au site">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </header>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <div className="px-5 pb-6 text-center lg:hidden">
          <Link href="/" className="text-xs muted underline decoration-line-strong underline-offset-4">
            Retour au site
          </Link>
        </div>
      </div>
    </div>
  );
}
