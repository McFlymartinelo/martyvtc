"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  ArrowUpRight,
  CalendarCheck,
  Car,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Phone,
  Plane,
  UserRound,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Sheet } from "@/src/aura/react";
import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";
import { whatsappHref } from "@/lib/whatsapp";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/contact", label: "Contact" },
];

const SERVICES = [
  { href: "/reservation?type=ville", label: "Course ville", description: "Paris, gares, rendez-vous.", icon: Car },
  { href: "/reservation?type=aeroport", label: "Aéroport", description: "CDG, Orly, Beauvais.", icon: Plane },
  { href: "/reservation?type=disposition", label: "Mise à disposition", description: "À l'heure ou à la journée.", icon: LayoutGrid },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { data, status } = useSession();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-[color:var(--aura-glass-strong)] backdrop-blur-xl">
        <div className="site-wrap flex h-16 items-center gap-3">
          <Link href="/" aria-label={`${brand.name} — accueil`} className="shrink-0">
            <Logo />
          </Link>

          <nav aria-label="Navigation principale" className="ml-4 hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-full px-4 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-surface-raised text-paper"
                    : "text-muted hover:bg-surface hover:text-paper",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/reservation"
              className={cn(
                "flex h-11 items-center rounded-full px-4 text-sm font-medium transition-colors",
                isActive("/reservation") ? "bg-surface-raised text-paper" : "text-muted hover:bg-surface hover:text-paper",
              )}
            >
              Réservation
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <a
              href={`tel:${brand.contact.telephone.replace(/\s/g, "")}`}
              className="aura-iconbtn hidden sm:inline-grid"
              aria-label={`Appeler ${brand.name}`}
            >
              <Phone className="h-4 w-4" />
            </a>

            <Link
              href={status === "authenticated" ? "/compte" : "/connexion"}
              className="aura-iconbtn"
              aria-label={status === "authenticated" ? "Mon compte" : "Connexion"}
            >
              <UserRound className="h-4 w-4" />
            </Link>

            <ButtonLink href="/reservation" size="sm" className="hidden sm:inline-flex">
              Réserver
            </ButtonLink>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="aura-iconbtn md:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={open}
              aria-controls="menu-mobile"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Menu"
        description={`${brand.contact.ville} · ${brand.contact.zone}`}
        footer={
          <div className="grid gap-2">
            <ButtonLink href="/reservation" block onClick={() => setOpen(false)}>
              <CalendarCheck className="h-4 w-4" /> Réserver un trajet
            </ButtonLink>
            <div className="grid grid-cols-2 gap-2">
              <a href={whatsappHref(`Bonjour ${brand.name}, je voudrais un trajet.`)} target="_blank" rel="noreferrer" className="aura-btn aura-btn--outline aura-btn--sm">
                WhatsApp
              </a>
              <a href={`tel:${brand.contact.telephone.replace(/\s/g, "")}`} className="aura-btn aura-btn--ghost aura-btn--sm">
                <Phone className="h-4 w-4" /> Appeler
              </a>
            </div>
          </div>
        }
      >
        <div id="menu-mobile" className="grid gap-5">
          <nav aria-label="Navigation mobile" className="grid gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-12 items-center justify-between rounded-2xl px-3 text-base font-medium",
                  isActive(item.href) ? "bg-accent-soft text-accent-strong" : "text-paper hover:bg-surface-raised",
                )}
              >
                {item.label}
                <ArrowUpRight className="h-4 w-4 opacity-50" />
              </Link>
            ))}
          </nav>

          <div>
            <p className="aura-eyebrow">Nos courses</p>
            <div className="mt-2 grid gap-1">
              {SERVICES.map((service) => (
                <Link
                  key={service.href}
                  href={service.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-surface-raised"
                >
                  <span className="aura-row__icon">
                    <service.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-paper">{service.label}</span>
                    <span className="block text-xs muted">{service.description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-raised p-4">
            <p className="aura-eyebrow">Contact direct</p>
            <a href={`mailto:${brand.contact.email}`} className="mt-2 flex items-center gap-2 text-sm text-paper">
              <Mail className="h-4 w-4 text-accent" /> {brand.contact.email}
            </a>
            <a href={`tel:${brand.contact.telephone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-2 text-sm text-paper">
              <Phone className="h-4 w-4 text-accent" /> {brand.contact.telephone}
            </a>
          </div>

          {status === "authenticated" ? (
            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{data.user?.name ?? "Mon compte"}</p>
                <p className="truncate text-xs muted">{data.user?.email}</p>
              </div>
              <div className="flex gap-2">
                {data.user?.role === "ADMIN" ? (
                  <Link href="/admin" onClick={() => setOpen(false)} className="aura-btn aura-btn--outline aura-btn--sm">
                    Admin
                  </Link>
                ) : null}
                <button
                  type="button"
                  className="aura-btn aura-btn--ghost aura-btn--sm"
                  onClick={() => {
                    setOpen(false);
                    void signOut({ callbackUrl: "/" });
                  }}
                >
                  <LogOut className="h-4 w-4" /> Sortir
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/connexion"
              onClick={() => setOpen(false)}
              className="text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-paper"
            >
              Déjà client ? Se connecter
            </Link>
          )}
        </div>
      </Sheet>
    </>
  );
}
