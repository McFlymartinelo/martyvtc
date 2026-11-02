"use client";

import { usePathname, useRouter } from "next/navigation";
import { CalendarPlus, House, Mail, Tag, UserRound } from "lucide-react";
import { BottomTabs, type TabItem } from "@/src/aura/react";

const TABS: Array<TabItem & { href: string }> = [
  { id: "accueil", label: "Accueil", icon: <House className="h-5 w-5" />, href: "/" },
  { id: "tarifs", label: "Tarifs", icon: <Tag className="h-5 w-5" />, href: "/tarifs" },
  {
    id: "reserver",
    label: "Réserver",
    icon: <CalendarPlus className="h-5 w-5" />,
    href: "/reservation",
    cta: true,
  },
  { id: "compte", label: "Compte", icon: <UserRound className="h-5 w-5" />, href: "/compte" },
  { id: "contact", label: "Contact", icon: <Mail className="h-5 w-5" />, href: "/contact" },
];

function activeId(pathname: string) {
  if (pathname === "/") return "accueil";
  if (pathname.startsWith("/tarifs")) return "tarifs";
  if (pathname.startsWith("/reservation") || pathname.startsWith("/paiement")) return "reserver";
  if (pathname.startsWith("/compte") || pathname.startsWith("/connexion") || pathname.startsWith("/inscription")) {
    return "compte";
  }
  if (pathname.startsWith("/contact")) return "contact";
  return "accueil";
}

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const value = activeId(pathname);

  return (
    <div className="mobile-tabbar md:hidden">
      <BottomTabs
        variant="capsule"
        label="Navigation principale"
        value={value}
        items={TABS.map(({ id, label, icon, badge, cta }) => ({ id, label, icon, badge, cta }))}
        onChange={(id) => {
          const tab = TABS.find((item) => item.id === id);
          if (tab && tab.id !== value) router.push(tab.href);
        }}
      />
    </div>
  );
}
