import type { Metadata } from "next";
import { Suspense } from "react";
import { InscriptionForm } from "@/components/auth/AuthForm";
import { hasGoogleAuth } from "@/lib/utils";

export const metadata: Metadata = { title: "Inscription", robots: { index: false, follow: false } };

export default function InscriptionPage() {
  return (
    <>
      <p className="eyebrow">Inscription</p>
      <h2 className="display-sub mt-2">Créer un accès.</h2>
      <p className="mt-2 text-sm muted">Un compte, c&apos;est ce qui permet de réserver et de garder l&apos;historique.</p>
      <div className="mt-6">
        <Suspense fallback={<p className="text-sm muted">Chargement…</p>}>
          <InscriptionForm googleEnabled={hasGoogleAuth()} />
        </Suspense>
      </div>
    </>
  );
}
