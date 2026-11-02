"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, CalendarRange, LayoutDashboard, Users } from "lucide-react";
import { BottomTabs } from "@/src/aura/react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Tableau de bord", short: "Bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/reservations", label: "Réservations", short: "Résa", icon: CalendarRange, exact: false },
  { href: "/admin/calendrier", label: "Calendrier", short: "Agenda", icon: CalendarDays, exact: false },
  { href: "/admin/clients", label: "Clients", short: "Clients", icon: Users, exact: false },
];

function isActive(pathname: string, href: string, exact: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation admin" className="hidden items-center gap-1 md:flex">
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href, link.exact);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors",
              active ? "bg-surface-raised text-paper" : "text-muted hover:bg-surface hover:text-paper",
            )}
          >
            <link.icon className="h-4 w-4" aria-hidden />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminMobileTabs() {
  const pathname = usePathname();
  const router = useRouter();
  const active = LINKS.find((link) => isActive(pathname, link.href, link.exact)) ?? LINKS[0];

  return (
    <div className="mobile-tabbar md:hidden">
      <BottomTabs
        variant="capsule"
        label="Navigation admin"
        value={active.href}
        items={LINKS.map((link) => ({
          id: link.href,
          label: link.short,
          icon: <link.icon className="h-5 w-5" />,
        }))}
        onChange={(href) => {
          if (href !== active.href) router.push(href);
        }}
      />
    </div>
  );
}
