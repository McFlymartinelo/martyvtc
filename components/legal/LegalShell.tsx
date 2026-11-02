import Link from "next/link";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/cgv", label: "CGV" },
  { href: "/confidentialite", label: "Confidentialité" },
];

export function LegalShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section className="site-section border-t-0">
      <div className="site-wrap max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display-title mt-3">{title}</h1>
        {intro ? <p className="lead mt-4">{intro}</p> : null}

        <div className="legal-prose mt-10">{children}</div>

        <nav aria-label="Informations légales" className="mt-12 flex flex-wrap gap-2 border-t border-line pt-6">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-[color:var(--aura-ink-2)] hover:border-line-strong hover:text-paper"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/contact"
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-[color:var(--aura-ink-2)] hover:border-line-strong hover:text-paper"
          >
            Contact
          </Link>
        </nav>
      </div>
    </section>
  );
}
