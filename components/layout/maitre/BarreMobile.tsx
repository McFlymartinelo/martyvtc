"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/config/brand";

/** Barre « Appeler / Réserver » en bas d'écran sur mobile, absente du parcours de réservation et de paiement. */
export function BarreMobile() {
  const pathname = usePathname();
  if (/^\/(reservation|paiement|connexion|inscription)/.test(pathname)) return null;
  return (
    <div className="barre-mobile">
      <a className="btn btn-line" href={`tel:${brand.contact.telephone.replace(/\s/g, "")}`}>
        Appeler
      </a>
      <Link className="btn" href="/reservation">
        Réserver un trajet
      </Link>
    </div>
  );
}
