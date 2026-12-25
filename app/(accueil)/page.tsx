import Link from "next/link";
import { BonDeCourse } from "@/components/accueil/BonDeCourse";
import { QUESTIONS } from "@/components/accueil/questions";
import { brand } from "@/config/brand";
import { zones } from "@/config/tarifs";
import { chargerTarifs } from "@/lib/reglages";
import type { Tarifs } from "@/lib/reglages-shared";
import { siteUrl } from "@/lib/utils";
import { whatsappHref } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const euros = (c: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const forfait = (t: Tarifs, a: string, b: string) => t.grille[[a, b].sort().join("-")];

// Avis repris de l'ancien accueil : à remplacer par de vrais témoignages clients.
const AVIS = [
  { texte: "Ponctuel à la minute, voiture impeccable, zéro blabla. C’est exactement ce que je cherche.", nom: "Camille R.", trajet: "de CDG au 8e" },
  { texte: "J’ai arrêté les plateformes après deux courses avec lui. Simple, humain, tarif clair.", nom: "Julien M.", trajet: "soirée d’entreprise" },
  { texte: "Mise à disposition toute une journée client. Discret, toujours là au bon moment.", nom: "Sofia K.", trajet: "à la journée" },
];

export default async function HomePage() {
  const t = await chargerTarifs();

  const aeroports = [
    { nom: "Roissy-CDG", note: "suivi du vol compris", prix: forfait(t, "paris", "cdg") },
    { nom: "Orly", prix: forfait(t, "paris", "orly") },
    { nom: "Beauvais", prix: forfait(t, "paris", "beauvais") },
  ];
  const ville = [
    { nom: "Dans Paris", prix: forfait(t, "paris", "paris") },
    { nom: "Paris ⟷ petite couronne", prix: forfait(t, "paris", "banlieue") },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TaxiService",
    name: brand.legalName,
    description: brand.description,
    url: siteUrl(),
    telephone: brand.contact.telephone,
    email: brand.contact.email,
    image: `${siteUrl()}/og.png`,
    priceRange: "€€",
    areaServed: zones.map((zone) => ({ "@type": "Place", name: zone.label })),
    address: { "@type": "PostalAddress", addressLocality: brand.contact.ville, addressCountry: "FR" },
    ...(brand.social.instagram ? { sameAs: [brand.social.instagram] } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="hero wrap">
        <div>
          <p className="date-line">Chauffeur privé à {brand.contact.ville} et en Île-de-France</p>
          <h1>
            Votre chauffeur,
            <br />
            <i>pas une application.</i>
          </h1>
          <p className="letter">
            Bonjour. Je m’appelle {brand.name}, je conduis seul, et je fais ce métier comme on le faisait avant : à l’heure, en silence si vous préférez, avec une
            voiture propre et un prix que vous connaissez avant de monter. Aéroports, gares, dîners, journées entières.
          </p>
          <div className="sign">
            <span className="scrib" aria-hidden>
              {brand.name}
            </span>
            <small>
              Chauffeur VTC indépendant
              <br />
              {brand.contact.ville} &amp; Île-de-France
            </small>
          </div>
        </div>
        <BonDeCourse />
      </section>

      <section className="carte" id="carte" aria-labelledby="carte-titre">
        <div className="wrap carte-in">
          <div>
            <h2 id="carte-titre">
              La carte,
              <br />
              <i>prix nets.</i>
            </h2>
            <p className="intro">
              Les prix ne changent pas quand il pleut, quand il y a grève ou quand tout le monde sort en même temps. Ils dépendent seulement d’où vous partez et où
              vous allez.
            </p>
            <p className="note">
              Entre {t.nuitDebutHeure} heures et {t.nuitFinHeure} heures, comptez {t.supplementNuitPourcent} % de plus.
              {t.siegeEnfantCents > 0 ? ` Siège enfant sur demande, ${euros(t.siegeEnfantCents)}.` : " Le siège enfant est prêté sur demande."} Un aller-retour réservé
              ensemble : {t.retourRemisePourcent} % de moins sur le retour.
            </p>
            <Link className="lien-clair" href="/tarifs">
              Tous les trajets et les options →
            </Link>
          </div>
          <div className="menu">
            <h3 className="sc">Aéroports, depuis Paris</h3>
            {aeroports.map((x) => (
              <Item key={x.nom} nom={x.nom} note={x.note} prix={x.prix != null ? euros(x.prix) : "sur devis"} />
            ))}
            <h3 className="sc">En ville</h3>
            {ville.map((x) => (
              <Item key={x.nom} nom={x.nom} prix={x.prix != null ? euros(x.prix) : "sur devis"} />
            ))}
            <h3 className="sc">À la journée</h3>
            <Item nom="Mise à disposition" note={`${t.dispositionMinimumHeures} heures au minimum`} prix={`${euros(t.dispositionHeureCents)} l’heure`} />
            <div className="orn" aria-hidden>
              · · ·
            </div>
          </div>
        </div>
      </section>

      <section className="svc wrap" aria-label="Le service">
        <div>
          <span className="n sc">I.</span>
          <h2>Je suis là avant vous.</h2>
          <p>Quinze minutes avant l’heure, devant la porte. À l’aéroport, je suis votre vol et je vous attends avec votre nom sur un carton.</p>
        </div>
        <div>
          <span className="n sc">II.</span>
          <h2>Vous faites ce que vous voulez.</h2>
          <p>Travailler, dormir, téléphoner. Je ne parle que si vous parlez. La température et la musique, c’est vous qui choisissez.</p>
        </div>
        <div>
          <span className="n sc">III.</span>
          <h2>Vous payez ce qui était prévu.</h2>
          <p>
            {brand.paiementAvantCourse ? "Un acompte en ligne, le reste à bord." : "Tout se règle à bord."} Pas de majoration, pas de pourboire attendu, une facture
            sur simple demande.
          </p>
        </div>
      </section>

      <section className="letters wrap" aria-labelledby="avis-titre">
        <h2 id="avis-titre">
          Ce qu’on m’a <i>écrit</i>
        </h2>
        <div className="l-grid">
          {AVIS.map((a) => (
            <figure key={a.nom} className="l-card">
              <blockquote>« {a.texte} »</blockquote>
              <figcaption>
                <b>{a.nom}</b> · {a.trajet}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="faq wrap" aria-labelledby="faq-titre">
        <div>
          <h2 id="faq-titre">
            Ce qu’on me demande <i>avant de monter</i>
          </h2>
          <p className="zones">Je travaille dans {brand.contact.ville} et la petite couronne, et je dessers Roissy, Orly et Beauvais.</p>
        </div>
        <div>
          {QUESTIONS.map((q) => (
            <details key={q.q}>
              <summary>{q.q}</summary>
              <p>{q.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="fin wrap">
        <h2>
          Un trajet à prévoir ? <i>Écrivez-moi, ou réservez.</i>
        </h2>
        <div>
          <Link className="btn" href="/reservation">
            Réserver un trajet
          </Link>
          <a className="btn btn-line" href={whatsappHref(`Bonjour ${brand.name}, je voudrais un trajet.`)} target="_blank" rel="noopener noreferrer">
            M’écrire sur WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}

function Item({ nom, note, prix }: { nom: string; note?: string; prix: string }) {
  return (
    <div className="item">
      <span>
        {nom}
        {note ? <small>{note}</small> : null}
      </span>
      <span className="dots" aria-hidden />
      <span className="pr">{prix}</span>
    </div>
  );
}
