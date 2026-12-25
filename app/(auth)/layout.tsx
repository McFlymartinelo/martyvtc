import Link from "next/link";
import { brand } from "@/config/brand";

const ARGUMENTS = ["Réservation en deux minutes", "Paiement sécurisé par Stripe", "Un seul chauffeur, pas de plateforme"];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="maitre auth">
      <aside className="auth-cote">
        <Link href="/" className="wm" aria-label={`${brand.name}, accueil`}>
          <span className="crest" aria-hidden>
            M
          </span>
          <b>{brand.name}</b>
        </Link>
        <div>
          <p className="auth-zone">{brand.contact.zone}</p>
          <h1>
            Votre accès,
            <br />
            <i>votre chauffeur.</i>
          </h1>
          <p className="auth-texte">Vos trajets, vos factures et vos réservations au même endroit.</p>
          <ul>
            {ARGUMENTS.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
        <small>
          © {new Date().getFullYear()} {brand.legalName}
        </small>
      </aside>

      <div className="auth-main">
        <header className="auth-haut">
          <Link href="/" className="wm" aria-label={`${brand.name}, accueil`}>
            <span className="crest" aria-hidden>
              M
            </span>
            <b>{brand.name}</b>
          </Link>
          <Link href="/">‹ Retour au site</Link>
        </header>
        <main id="contenu" className="auth-form">
          <div>{children}</div>
        </main>
      </div>
    </div>
  );
}
