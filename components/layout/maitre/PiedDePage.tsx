import Link from "next/link";
import { BarreMobile } from "@/components/layout/maitre/BarreMobile";
import { brand } from "@/config/brand";

const tel = brand.contact.telephone;

export function PiedDePage() {
  return (
    <>
      <footer className="foot">
        <div className="wrap">
          <div>
            <div className="wm">
              <span className="crest" aria-hidden>
                M
              </span>
              <b>{brand.name}</b>
              <small>chauffeur privé</small>
            </div>
            <p>
              {brand.legalName}, chauffeur VTC indépendant.
              <br />
              {brand.contact.ville} · {brand.contact.zone}.
            </p>
          </div>
          <div>
            <h2>Me joindre</h2>
            <a className="lin" href={`tel:${tel.replace(/\s/g, "")}`}>
              {tel.replace(/^\+33\s?/, "0")}
            </a>
            <br />
            <a href={`mailto:${brand.contact.email}`}>{brand.contact.email}</a>
          </div>
          <nav aria-label="Plan du site">
            <h2>Le site</h2>
            <Link href="/reservation">Réserver</Link>
            <br />
            <Link href="/tarifs">Tarifs</Link>
            <br />
            <Link href="/compte">Mon compte</Link>
          </nav>
          <nav aria-label="Informations légales">
            <h2>Le reste</h2>
            <Link href="/cgv">Conditions générales</Link>
            <br />
            <Link href="/mentions-legales">Mentions légales</Link>
            <br />
            <Link href="/confidentialite">Confidentialité</Link>
          </nav>
        </div>
      </footer>
      <BarreMobile />
    </>
  );
}
