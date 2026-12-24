import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { legal } from "@/config/legal";
import { tarifs } from "@/config/tarifs";
import { duree, eur2, heure, jourLong } from "@/components/admin/bureau/format";
import { TYPES, nomClient } from "@/lib/admin-courses-shared";
import { devisParJeton, htDe, statutAffiche, STATUTS_DEVIS } from "@/lib/devis";
import { ReponseDevis } from "./ReponseDevis";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { jeton: string } }): Promise<Metadata> {
  const devis = await devisParJeton(params.jeton);
  return {
    title: devis ? `Devis ${devis.reference}` : "Devis",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/** Champ juridique affiché seulement s'il a été renseigné dans config/legal.ts. */
const renseigne = (v: string) => (v.startsWith("[") ? null : v);

export default async function DevisPublicPage({ params }: { params: { jeton: string } }) {
  const devis = await devisParJeton(params.jeton);
  if (!devis) notFound();

  const statut = statutAffiche(devis);
  const ht = htDe(devis.totalCents);
  const ex = legal.exploitant;
  const mentions = [
    renseigne(ex.nom),
    renseigne(ex.formeJuridique),
    renseigne(ex.siret) && `SIRET ${ex.siret}`,
    renseigne(ex.tvaIntracommunautaire) && `TVA ${ex.tvaIntracommunautaire}`,
    renseigne(legal.activite.registreVtc) && `Registre VTC ${legal.activite.registreVtc}`,
  ].filter(Boolean);

  return (
    <div className="bureau b-public">
      <article className="b-doc" aria-labelledby="doc-titre">
        <header className="b-doc-head">
          <div>
            <div className="b-doc-brand">{brand.name}</div>
            <div className="b-doc-sub">
              {brand.legalName} · chauffeur privé
              <br />
              {brand.contact.telephone} · {brand.contact.email}
              {renseigne(ex.adresse) ? (
                <>
                  <br />
                  {ex.adresse}
                </>
              ) : null}
            </div>
          </div>
          <div className="b-doc-ref">
            <h1 id="doc-titre">Devis</h1>
            <div className="num">{devis.reference}</div>
            <div className="b-doc-sub">du {jourLong(devis.envoyeLe ?? devis.createdAt)}</div>
          </div>
        </header>

        <section className="b-doc-parties">
          <div>
            <div className="b-sect">Pour</div>
            <b>{nomClient(devis.client)}</b>
            {devis.client.societe ? <div>{devis.client.societe}</div> : null}
            {devis.client.email ? <div>{devis.client.email}</div> : null}
            {devis.client.telephone ? <div>{devis.client.telephone}</div> : null}
          </div>
          <div>
            <div className="b-sect">Statut</div>
            <span className={`b-chip ${statut === "ACCEPTE" ? "CONFIRMEE" : statut === "ENVOYE" ? "EN_ATTENTE" : statut === "BROUILLON" ? "TERMINEE" : "ANNULEE"}`}>
              {STATUTS_DEVIS[statut]}
            </span>
            <div style={{ marginTop: 6 }}>
              {statut === "ACCEPTE" || statut === "REFUSE"
                ? devis.reponduLe
                  ? `le ${jourLong(devis.reponduLe)}`
                  : null
                : `${statut === "EXPIRE" ? "expiré depuis le" : "valable jusqu’au"} ${jourLong(devis.expireLe)}`}
            </div>
          </div>
        </section>

        {devis.message ? <p className="b-doc-msg">{devis.message}</p> : null}

        {devis.objet || devis.depart || devis.dateHeure ? (
          <section>
            <div className="b-sect">La prestation</div>
            {devis.objet ? <p style={{ margin: "0 0 8px", fontSize: 17 }}>{devis.objet}</p> : null}
            <dl className="b-doc-trajet">
              {devis.dateHeure ? (
                <>
                  <dt>Date</dt>
                  <dd>
                    {jourLong(devis.dateHeure)}, {heure(devis.dateHeure)}
                  </dd>
                </>
              ) : null}
              {devis.depart ? (
                <>
                  <dt>Départ</dt>
                  <dd>{devis.depart}</dd>
                </>
              ) : null}
              {devis.arrivee ? (
                <>
                  <dt>{devis.typeCourse === "disposition" ? "Destination" : "Arrivée"}</dt>
                  <dd>{devis.arrivee}</dd>
                </>
              ) : null}
              <dt>Prestation</dt>
              <dd>
                {TYPES[devis.typeCourse] ?? devis.typeCourse}
                {devis.typeCourse === "disposition" && devis.heuresDisposition ? `, ${devis.heuresDisposition} h` : ""}
                {` · ${devis.nombrePassagers} passager${devis.nombrePassagers > 1 ? "s" : ""}`}
                {devis.siegeEnfant ? " · siège enfant" : ""}
                {devis.kilometres ? ` · ${devis.kilometres} km` : ""}
                {devis.dureeMinutes && devis.typeCourse !== "disposition" ? ` · environ ${duree(devis.dureeMinutes)}` : ""}
              </dd>
            </dl>
          </section>
        ) : null}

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
            {devis.lignes.map((l, i) => (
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
                TVA {tarifs.tvaPourcent} %
              </td>
              <td className="r num">{eur2(devis.totalCents - ht)}</td>
            </tr>
            <tr className="b-doc-total">
              <td colSpan={3} className="r">
                Total TTC
              </td>
              <td className="r num">{eur2(devis.totalCents)}</td>
            </tr>
          </tfoot>
        </table>

        <ReponseDevis jeton={devis.jeton} statut={statut} totalLabel={eur2(devis.totalCents)} />

        <footer className="b-doc-fine">
          Prix fixe, toutes taxes comprises (TVA {tarifs.tvaPourcent} %, transport de personnes). Transport sur réservation préalable
          uniquement (VTC). Annulation gratuite jusqu’à 4 heures avant la prise en charge.
          {mentions.length ? <> {mentions.join(" · ")}.</> : null}
        </footer>
      </article>
    </div>
  );
}
