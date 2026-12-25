"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { brand } from "@/config/brand";

const tel = brand.contact.telephone;

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/contact", label: "Contact" },
];

export function EnTete() {
  const pathname = usePathname();
  const { status } = useSession();
  const actif = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href)) || undefined;
  const connecte = status === "authenticated";

  return (
    <header className="top wrap">
      <nav aria-label="Navigation principale">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={actif(n.href) && "page"}>
            {n.label}
          </Link>
        ))}
      </nav>
      <Link href="/" className="wm" aria-label={`${brand.name}, accueil`}>
        <span className="crest" aria-hidden>
          M
        </span>
        <b>{brand.name}</b>
      </Link>
      <div className="right">
        <a className="tel lin" href={`tel:${tel.replace(/\s/g, "")}`}>
          {tel.replace(/^\+33\s?/, "0")}
        </a>
        <Link href={connecte ? "/compte" : "/connexion"} className="compte" aria-current={actif("/compte") && "page"}>
          {connecte ? "Mon compte" : "Connexion"}
        </Link>
        <Link className="btn" href="/reservation">
          Réserver
        </Link>
      </div>
    </header>
  );
}
