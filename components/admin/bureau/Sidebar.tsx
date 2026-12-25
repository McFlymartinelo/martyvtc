"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { MartyLogo } from "@/components/brand/MartySymbol";

type Item = { href: string; label: string; exact?: boolean; badge?: number; soon?: boolean };

export function Sidebar({
  name,
  demandes,
  devisAConvertir = 0,
  aFacturer = 0,
  documentsAEcheance = 0,
}: {
  name: string;
  demandes: number;
  devisAConvertir?: number;
  aFacturer?: number;
  documentsAEcheance?: number;
}) {
  const pathname = usePathname();

  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Au quotidien",
      items: [
        { href: "/admin", label: "Tableau de bord", exact: true },
        { href: "/admin/courses", label: "Courses", badge: demandes },
        { href: "/admin/agenda", label: "Agenda" },
        { href: "/admin/calendrier", label: "Créneaux ouverts" },
        { href: "/admin/carte", label: "Carte & tarif" },
      ],
    },
    {
      title: "Commercial",
      items: [
        { href: "/admin/devis", label: "Devis", badge: devisAConvertir },
        { href: "/admin/factures", label: "Factures", badge: aFacturer },
        { href: "/admin/clients", label: "Clients" },
      ],
    },
    {
      title: "L’entreprise",
      items: [
        { href: "/admin/depenses", label: "Dépenses" },
        { href: "/admin/vehicule", label: "Véhicule", badge: documentsAEcheance },
        { href: "/admin/reglages", label: "Réglages" },
      ],
    },
  ];

  const active = (item: Item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));

  return (
    <aside className="b-side">
      <Link href="/admin" className="b-wm" aria-label="Le bureau, tableau de bord">
        <MartyLogo className="b-logo" />
        <small>le bureau</small>
      </Link>
      <nav className="b-menu" aria-label="Navigation admin">
        {groups.map((group) => (
          <div key={group.title} style={{ display: "contents" }}>
            <h6 className="sc">{group.title}</h6>
            {group.items.map((item) =>
              item.soon ? (
                <span key={item.label} className="soon" title="Prochaine étape">
                  {item.label} <em>bientôt</em>
                </span>
              ) : (
                <Link key={item.href} href={item.href} aria-current={active(item) ? "page" : undefined}>
                  {item.label}
                  {item.badge ? <span className="b-badge">{item.badge}</span> : null}
                </Link>
              ),
            )}
          </div>
        ))}
      </nav>
      <div className="b-side-foot">
        Connecté : {name}
        <br />
        <Link href="/">Voir le site</Link> ·{" "}
        <button type="button" onClick={() => void signOut({ callbackUrl: "/" })}>
          se déconnecter
        </button>
      </div>
    </aside>
  );
}

export function PageHead({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="b-top">
      <h1>{title}</h1>
      {children ? <div className="r">{children}</div> : null}
    </div>
  );
}
