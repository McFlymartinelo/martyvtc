import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { brand } from "@/config/brand";
import { whatsappHref } from "@/lib/whatsapp";

const SITE_LINKS = [
  { href: "/reservation", label: "Réserver" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/contact", label: "Contact" },
  { href: "/compte", label: "Mon compte" },
];

const LEGAL_LINKS = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/cgv", label: "CGV" },
  { href: "/confidentialite", label: "Confidentialité" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line pb-24 pt-14 md:pb-10">
      <div className="site-wrap">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed muted">{brand.description}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink href="/reservation" size="sm">
                Réserver
              </ButtonLink>
              <a
                href={whatsappHref(`Bonjour ${brand.name}, je voudrais un trajet.`)}
                target="_blank"
                rel="noreferrer"
                className="aura-btn aura-btn--outline aura-btn--sm"
              >
                WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <nav aria-label="Plan du site">
            <p className="aura-eyebrow">Le site</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {SITE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[color:var(--aura-ink-2)] transition-colors hover:text-paper">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Informations légales">
            <p className="aura-eyebrow">Informations</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[color:var(--aura-ink-2)] transition-colors hover:text-paper">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="aura-eyebrow">Contact</p>
            <ul className="mt-3 grid gap-3 text-sm">
              <li>
                <a href={`tel:${brand.contact.telephone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-[color:var(--aura-ink-2)] hover:text-paper">
                  <Phone className="h-4 w-4 text-accent" /> {brand.contact.telephone}
                </a>
              </li>
              <li>
                <a href={`mailto:${brand.contact.email}`} className="flex items-center gap-2 text-[color:var(--aura-ink-2)] hover:text-paper">
                  <Mail className="h-4 w-4 text-accent" /> {brand.contact.email}
                </a>
              </li>
              <li className="flex items-start gap-2 text-[color:var(--aura-ink-2)]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>
                  {brand.contact.ville}
                  <br />
                  {brand.contact.zone}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-xs muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.legalName}. Tous droits réservés.
          </p>
          <p>Paiement sécurisé par Stripe · Réservation directe, sans plateforme.</p>
        </div>
      </div>
    </footer>
  );
}
