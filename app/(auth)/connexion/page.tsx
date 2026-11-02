import type { Metadata } from "next";
import { Suspense } from "react";
import { ConnexionForm } from "@/components/auth/AuthForm";
import { hasGoogleAuth } from "@/lib/utils";

export const metadata: Metadata = { title: "Connexion", robots: { index: false, follow: false } };

export default function ConnexionPage() {
  return (
    <>
      <p className="eyebrow">Connexion</p>
      <h2 className="display-sub mt-2">Bon retour.</h2>
      <p className="mt-2 text-sm muted">Retrouvez vos trajets, vos factures et vos créneaux.</p>
      <div className="mt-6">
        <Suspense fallback={<p className="text-sm muted">Chargement…</p>}>
          <ConnexionForm googleEnabled={hasGoogleAuth()} />
        </Suspense>
      </div>
    </>
  );
}
