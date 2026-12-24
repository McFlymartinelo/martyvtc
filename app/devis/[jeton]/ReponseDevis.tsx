"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StatutDevisAffiche } from "@/lib/devis-shared";
import { repondreDevis } from "./actions";

export function ReponseDevis({ jeton, statut, totalLabel }: { jeton: string; statut: StatutDevisAffiche; totalLabel: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [etape, setEtape] = useState<"choix" | "accepter" | "refuser">("choix");
  const [error, setError] = useState<string>();
  const [fait, setFait] = useState<"accepte" | "refuse" | null>(null);

  const repondre = (accepte: boolean) =>
    start(async () => {
      setError(undefined);
      const res = await repondreDevis(jeton, accepte);
      if (!res.ok) return setError(res.error);
      setFait(accepte ? "accepte" : "refuse");
      router.refresh();
    });

  const imprimer = (
    <button type="button" className="b-btn ghost sm" onClick={() => window.print()}>
      Imprimer ou enregistrer en PDF
    </button>
  );

  if (fait === "accepte" || (statut === "ACCEPTE" && !fait))
    return (
      <div className="b-doc-reponse ok" role="status">
        <b>Devis accepté. Merci.</b> Je vous recontacte pour confirmer les derniers détails.
        <div className="b-doc-actions">{imprimer}</div>
      </div>
    );
  if (fait === "refuse" || (statut === "REFUSE" && !fait))
    return (
      <div className="b-doc-reponse" role="status">
        Devis refusé. Merci de votre réponse ; n’hésitez pas à me recontacter pour une autre proposition.
        <div className="b-doc-actions">{imprimer}</div>
      </div>
    );
  if (statut === "EXPIRE")
    return (
      <div className="b-doc-reponse" role="status">
        Ce devis a expiré. Contactez-moi pour une proposition à jour.
        <div className="b-doc-actions">{imprimer}</div>
      </div>
    );
  if (statut === "BROUILLON")
    return (
      <div className="b-doc-reponse" role="status">
        Aperçu : ce devis n’a pas encore été envoyé.
        <div className="b-doc-actions">{imprimer}</div>
      </div>
    );

  return (
    <div className="b-doc-reponse">
      {etape === "choix" ? (
        <div className="b-doc-actions">
          <button type="button" className="b-btn" onClick={() => setEtape("accepter")}>
            Accepter le devis
          </button>
          <button type="button" className="b-btn line" onClick={() => setEtape("refuser")}>
            Refuser
          </button>
          {imprimer}
        </div>
      ) : etape === "accepter" ? (
        <>
          <p style={{ margin: "0 0 12px" }}>
            Vous acceptez ce devis pour un montant de <b className="num">{totalLabel} TTC</b>. La prestation sera ensuite confirmée
            avec vous.
          </p>
          <div className="b-doc-actions">
            <button type="button" className="b-btn" disabled={pending} onClick={() => repondre(true)}>
              {pending ? "Envoi…" : "Je confirme accepter le devis"}
            </button>
            <button type="button" className="b-btn ghost" disabled={pending} onClick={() => setEtape("choix")}>
              Retour
            </button>
          </div>
        </>
      ) : (
        <>
          <p style={{ margin: "0 0 12px" }}>Vous refusez ce devis. Vous pourrez toujours me recontacter pour une autre proposition.</p>
          <div className="b-doc-actions">
            <button type="button" className="b-btn danger" disabled={pending} onClick={() => repondre(false)}>
              {pending ? "Envoi…" : "Je refuse le devis"}
            </button>
            <button type="button" className="b-btn ghost" disabled={pending} onClick={() => setEtape("choix")}>
              Retour
            </button>
          </div>
        </>
      )}
      {error ? (
        <p className="b-error" role="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
