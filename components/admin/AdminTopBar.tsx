"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { ExternalLink, Home, LogOut } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { AdminNav } from "@/components/admin/AdminNav";

export function AdminTopBar({ name, email }: { name: string; email: string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[color:var(--aura-glass-strong)] backdrop-blur-xl">
      <div className="site-wrap flex h-16 items-center gap-3">
        <Link href="/admin" aria-label="Tableau de bord" className="flex items-center gap-2">
          <Logo showWordmark={false} />
          <span className="font-display text-[15px] font-semibold tracking-[-0.03em]">Admin</span>
        </Link>

        <div className="ml-3">
          <AdminNav />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/" className="aura-iconbtn sm:hidden" aria-label="Voir le site">
            <Home className="h-4 w-4" />
          </Link>
          <Link href="/" className="aura-btn aura-btn--ghost aura-btn--sm hidden sm:inline-flex">
            Voir le site <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <div className="hidden text-right lg:block">
            <p className="text-xs font-semibold leading-tight">{name}</p>
            <p className="text-[10px] leading-tight muted">{email}</p>
          </div>
          <button
            type="button"
            className="aura-iconbtn"
            aria-label="Se déconnecter"
            onClick={() => void signOut({ callbackUrl: "/" })}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
