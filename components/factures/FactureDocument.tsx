import { brand } from "@/config/brand";
import { legal } from "@/config/legal";
import { eur2, jourLong } from "@/components/admin/bureau/format";
import { CHIP_FACTURE, ETATS_FACTURE, htFacture, type FactureDTO } from "@/lib/factures-shared";

/** Champ juridique affiché seulement s'il a été renseigné dans config/legal.ts. */
const renseigne = (v: string) => (v.startsWith("[") ? null : v);

/** Mentions vendeur obligatoires encore à compléter (affichées en alerte côté admin). */
export function mentionsManquantes() {
  const ex = legal.exploitant;
  return [
    ["nom de l’exploitant", ex.nom],
    ["SIRET", ex.siret],
    ["adresse", ex.adresse],
    ["TVA intracommunautaire ou mention d’exonération", ex.tvaIntracommunautaire],
  ]
    .filter(([, v]) => v.startsWith("["))
    .map(([k]) => k);
}

/** La facture telle que le client la reçoit et l'imprime. */
export function FactureDocument({ f, children }: { f: FactureDTO; children?: React.ReactNode }) {
  const ex = legal.exploitant;
  const ht = htFacture(f.totalCents, f.tvaPourcent);
  const avoir = f.type === "AVOIR";
  const vendeur = [renseigne(ex.formeJuridique), renseigne(ex.siret) && `SIRET ${ex.siret}`, renseigne(ex.rcs)].filter(Boolean);

  return (
    <article className="b-doc" aria-labelledby="doc-titre">
      <header className="b-doc-head">
        <div>
          <div className="b-doc-brand">{brand.name}</div>
          <div className="b-doc-sub">
            {renseigne(ex.nom) ?? brand.legalName}
            {renseigne(ex.adresse) ? (
              <>
                <br />
                {ex.adresse}
              </>
            ) : null}
            <br />
            {brand.contact.telephone} · {brand.contact.email}
            {vendeur.length ? (
              <>
                <br />
                {vendeur.join(" · ")}
              </>
            ) : null}
            {renseigne(ex.tvaIntracommunautaire) ? (
              <>
                <br />
                TVA {ex.tvaIntracommunautaire}
              </>
            ) : null}
          </div>
        </div>
        <div className="b-doc-ref">
          <h1 id="doc-titre">{avoir ? "Avoir" : "Facture"}</h1>
          <div className="num">{f.reference}</div>
          <div className="b-doc-sub">émise le {jourLong(f.emiseLe)}</div>
          {f.origine ? <div className="b-doc-sub">annule la facture {f.origine.reference}</div> : null}
        </div>
      </header>

      <section className="b-doc-parties">
        <div>
          <div className="b-sect">Facturé à</div>
          <b>{f.clientSociete ?? f.clientNom}</b>
          {f.clientSociete ? <div>à l’attention de {f.clientNom}</div> : null}
          {f.clientAdresse ? <div style={{ whiteSpace: "pre-line" }}>{f.clientAdresse}</div> : null}
          {f.clientEmail ? <div>{f.clientEmail}</div> : null}
        </div>
        <div>
          <div className="b-sect">{avoir ? "Pièce" : "Règlement"}</div>
          <span className={`b-chip ${CHIP_FACTURE[f.etat]}`}>{ETATS_FACTURE[f.etat]}</span>
          {!avoir && f.etat !== "ANNULEE" ? (
            <div style={{ marginTop: 6 }}>
              {f.reste > 0 ? (
                <>
                  {new Date(f.echeance).getTime() - new Date(f.emiseLe).getTime() < 864e5 ? "payable à réception" : `à régler avant le ${jourLong(f.echeance)}`}
                </>
              ) : (
                "réglée, merci"
              )}
            </div>
          ) : null}
        </div>
      </section>

      <table className="b-table b-doc-lignes">
        <thead>
          <tr>
            <th>Désignation</th>
            <th className="r">Qté</th>
            <th className="r">Prix unitaire TTC</th>
            <th className="r">Total TTC</th>
          </tr>
        </thead>
        <tbody>
          {f.lignes.map((l, i) => (
            <tr key={i}>
              <td>{l.libelle}</td>
              <td className="r num">{String(l.quantite).replace(".", ",")}</td>
              <td className="r num">{eur2(l.prixUnitaireCents)}</td>
              <td className="r num">{eur2(Math.round(l.quantite * l.prixUnitaireCents))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="r">
              Total HT
            </td>
            <td className="r num">{eur2(ht)}</td>
          </tr>
          <tr>
            <td colSpan={3} className="r">
              TVA {f.tvaPourcent} %
            </td>
            <td className="r num">{eur2(f.totalCents - ht)}</td>
          </tr>
          <tr className="b-doc-total">
            <td colSpan={3} className="r">
              Total TTC
            </td>
            <td className="r num">{eur2(f.totalCents)}</td>
          </tr>
          {!avoir && f.paye > 0 && f.etat !== "ANNULEE" ? (
            <>
              <tr>
                <td colSpan={3} className="r">
                  Déjà réglé
                </td>
                <td className="r num">− {eur2(f.paye)}</td>
              </tr>
              <tr className="b-doc-total">
                <td colSpan={3} className="r">
                  Reste à payer
                </td>
                <td className="r num">{eur2(f.reste)}</td>
              </tr>
            </>
          ) : null}
        </tfoot>
      </table>

      {children}

      <footer className="b-doc-fine">
        {f.mention ? <p style={{ margin: "0 0 8px", whiteSpace: "pre-line" }}>{f.mention}</p> : null}
        Transport de personnes, TVA {f.tvaPourcent} %. Règlement par carte, virement, espèces ou chèque.
        {renseigne(legal.activite.registreVtc) ? ` Registre VTC ${legal.activite.registreVtc}.` : ""}
        {renseigne(legal.activite.assurance) ? ` Assurance RC professionnelle : ${legal.activite.assurance}.` : ""}
      </footer>
    </article>
  );
}
