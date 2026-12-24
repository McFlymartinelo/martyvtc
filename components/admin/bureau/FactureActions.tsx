"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { eur, jourCourt } from "@/components/admin/bureau/format";
import { FactureChip } from "@/components/admin/bureau/FacturesView";
import type { FactureDTO } from "@/lib/factures-shared";
import { creerAvoir, encaisserFacture, envoyerFacture } from "@/app/admin/factures/actions";

const MODES = [
  ["virement", "virement"],
  ["carte", "carte"],
  ["especes", "espèces"],
  ["cheque", "chèque"],
] as const;

export function FactureActions({ f }: { f: FactureDTO }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [avoirOuvert, setAvoirOuvert] = useState(false);
  const [motif, setMotif] = useState("");

  const lancer = (fn: () => Promise<{ ok: boolean; error?: string; id?: string }>, succes: string, aller?: (id?: string) => string) =>
    start(async () => {
      setError(undefined);
      setInfo(undefined);
      const res = await fn();
      if (!res.ok) return setError(res.error);
      setInfo(succes);
      if (aller) router.push(aller(res.id));
      router.refresh();
    });

  const lien = typeof window !== "undefined" ? `${window.location.origin}/facture/${f.jeton}` : "";
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(lien);
      setInfo("Lien copié.");
    } catch {
      setInfo(lien);
    }
  };

  const facture = f.type === "FACTURE";
  const annulee = !!f.avoir;

  return (
    <aside className="b-devis-side">
      <section className="b-card">
        <div className="b-card-h">
          <h3>Règlement</h3>
          <FactureChip f={f} />
        </div>
        <div className="b-card-b">
          <div className="b-big-price num">{eur(facture && !annulee ? f.reste : f.totalCents)}</div>
          <div style={{ fontSize: 13.5, color: "var(--b-ink-3)", marginTop: 6 }}>
            {facture && !annulee ? (f.reste ? `reste dû sur ${eur(f.totalCents)}` : `${eur(f.totalCents)} réglés`) : f.type === "AVOIR" ? "montant de l’avoir" : "facture annulée"}
          </div>
          <dl className="b-timeline">
            <dt>Émise</dt>
            <dd>{jourCourt(f.emiseLe)}</dd>
            {facture ? (
              <>
                <dt>Échéance</dt>
                <dd className={f.etat === "EN_RETARD" ? "b-down" : ""}>{jourCourt(f.echeance)}</dd>
              </>
            ) : null}
            <dt>Envoyée</dt>
            <dd>{f.envoyeLe ? jourCourt(f.envoyeLe) : "pas encore"}</dd>
            {f.courses.length ? (
              <>
                <dt>Course{f.courses.length > 1 ? "s" : ""}</dt>
                <dd>
                  {f.courses.map((c, i) => (
                    <span key={c.id}>
                      {i ? ", " : ""}
                      <Link href={`/admin/courses?ouvrir=${c.id}`}>n° {c.numero}</Link>
                    </span>
                  ))}
                </dd>
              </>
            ) : null}
            {f.avoir ? (
              <>
                <dt>Annulée par</dt>
                <dd>
                  <Link href={`/admin/factures/${f.avoir.id}`}>{f.avoir.reference}</Link>
                </dd>
              </>
            ) : null}
            {f.origine ? (
              <>
                <dt>Annule</dt>
                <dd>
                  <Link href={`/admin/factures/${f.origine.id}`}>{f.origine.reference}</Link>
                </dd>
              </>
            ) : null}
          </dl>
        </div>
      </section>

      {error ? (
        <div className="b-error" role="alert">
          {error}
        </div>
      ) : null}
      {info ? (
        <div className="b-note" role="status" style={{ wordBreak: "break-all" }}>
          {info}
        </div>
      ) : null}

      <section className="b-card">
        <div className="b-card-h">
          <h3>Actions</h3>
        </div>
        <div className="b-card-b b-actions">
          {facture && !annulee && f.reste > 0 ? (
            <>
              <p className="b-hint-sm" style={{ marginTop: 0 }}>
                Encaisser le solde de {eur(f.reste)} :
              </p>
              <div className="b-actions-row">
                {MODES.map(([m, l]) => (
                  <button key={m} type="button" className="b-btn sm" disabled={pending} onClick={() => lancer(() => encaisserFacture(f.id, m), `Encaissé par ${l}.`)}>
                    {l}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <button
            type="button"
            className="b-btn line"
            disabled={pending || !f.clientEmail}
            title={f.clientEmail ? undefined : "Pas d’e-mail pour ce client"}
            onClick={() => lancer(() => envoyerFacture(f.id), `Envoyée à ${f.clientEmail}.`)}
          >
            {f.envoyeLe ? (f.etat === "EN_RETARD" ? "Relancer par e-mail" : "Renvoyer par e-mail") : "Envoyer par e-mail"}
          </button>
          <div className="b-actions-row">
            <button type="button" className="b-btn line sm" onClick={copier}>
              Copier le lien
            </button>
            <a className="b-btn line sm" href={`/facture/${f.jeton}`} target="_blank" rel="noreferrer">
              Version client / PDF
            </a>
          </div>

          {facture && !annulee ? (
            avoirOuvert ? (
              <div className="b-box b-fg">
                <div className="b-f">
                  <label htmlFor="av-motif">Motif de l’avoir</label>
                  <input id="av-motif" value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Ex. erreur de montant, course annulée" autoFocus />
                </div>
                <p className="b-hint-sm" style={{ margin: 0 }}>
                  L’avoir annule toute la facture. Les courses redeviennent « à facturer » pour émettre une facture corrigée. Les encaissements restent sur les courses.
                </p>
                <div className="b-actions-row">
                  <button type="button" className="b-btn ghost sm" onClick={() => setAvoirOuvert(false)}>
                    Annuler
                  </button>
                  <button
                    type="button"
                    className="b-btn danger sm"
                    disabled={pending || motif.trim().length < 3}
                    onClick={() => lancer(() => creerAvoir(f.id, motif), "Avoir émis.", (id) => `/admin/factures/${id}`)}
                  >
                    Émettre l’avoir
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="b-btn ghost sm" onClick={() => setAvoirOuvert(true)}>
                Annuler par un avoir…
              </button>
            )
          ) : null}
        </div>
      </section>
    </aside>
  );
}
