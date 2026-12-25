# Marty VTC

Site de réservation VTC en marque blanche — **Next.js 14**, **Prisma/PostgreSQL**, **Auth.js**, **Stripe Checkout**, design system **Aura**.

Le site est pensé comme un produit fini : réservation en 3 étapes, calendrier de créneaux en temps réel, espace client, back-office complet, e-mails transactionnels, PWA installable et déploiement Docker/Caddy.

---

## Démarrage local

### 1. Base de données

```bash
docker compose -f docker-compose.dev.yml up -d
```

Le Postgres de développement écoute sur **5433** (pour ne pas entrer en conflit avec un Postgres déjà installé sur 5432).

### 2. Variables d'environnement

```bash
cp .env.example .env
```

Pour un poste local, remplacer `DATABASE_URL` par :

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/martyvtc?schema=public
```

### 3. Migrations, seed, démarrage

```bash
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

- Site : http://localhost:3000
- Admin : http://localhost:3000/admin
- Identifiants seed par défaut : `admin@localhost` / `changeme123`

Le seed ouvre une fenêtre glissante de 60 jours de créneaux. **Relancez `npm run db:seed` régulièrement** (cron) si vous voulez que de nouveaux créneaux restent disponibles.

### Données de démonstration

Le seed ne crée pas de réservations par défaut. Pour en ajouter :

```bash
SEED_DEMO=true npm run db:seed
```

---

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | `prisma generate` + build Next.js |
| `npm run start` | Serveur de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript strict |
| `npm test` | Tests de calcul (prix, dates, factures…), sans base |
| `npm run test:db` | Tests avec PostgreSQL (facturation, devis, réservations, Stripe) |
| `npm run db:migrate` | Créer/appliquer une migration en dev |
| `npm run db:migrate:deploy` | Appliquer les migrations en production |
| `npm run db:seed` | Admin + créneaux (et démo si `SEED_DEMO=true`) |
| `npm run db:studio` | Prisma Studio |

### Tests

`npm run test:db` utilise une base à part, **vidée à chaque test** : celle de `TEST_DATABASE_URL`, sinon la base de `.env.development.local` suffixée par `_test` (créée au besoin). Un nom qui ne finit pas par `_test` est refusé.

GitHub Actions lance les tests, le lint et le build sur chaque pull request et sur `main` (`.github/workflows/tests.yml`).

Un test marqué `it.fails` décrit un bug connu : il échouera une fois le bug corrigé, il suffit alors de retirer `.fails`.

---

## Variables d'environnement

| Variable | Obligatoire | Rôle |
|---|---|---|
| `DATABASE_URL` | oui | Connexion PostgreSQL |
| `AUTH_SECRET` / `NEXTAUTH_SECRET` | oui | Secret Auth.js (32+ caractères) |
| `NEXTAUTH_URL` / `AUTH_URL` | oui | URL publique exacte du site |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | au seed | Compte administrateur initial |
| `STRIPE_SECRET_KEY` | pour payer | Clé secrète Stripe |
| `STRIPE_WEBHOOK_SECRET` | pour payer | Secret du webhook |
| `RESEND_API_KEY` | recommandé | Envoi réel des e-mails |
| `EMAIL_FROM` | recommandé | Expéditeur vérifié (ex. `Marty <contact@domaine.fr>`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optionnel | Connexion Google |
| `SEED_ON_START` | production | Seed au premier démarrage Docker |
| `SEED_DEMO` | optionnel | Ajoute des réservations de démonstration |

> Les e-mails sont **loggés en console** tant que `RESEND_API_KEY` est absente. C'est volontaire pour le développement, mais il faut une clé réelle avant la mise en ligne.

---

## Paiement Stripe

Le paiement utilise **Stripe Checkout hébergé** : aucune donnée bancaire ne transite par le site et aucune clé publishable n'est nécessaire côté navigateur.

1. Renseigner `STRIPE_SECRET_KEY`.
2. Créer un webhook vers `https://votre-domaine.fr/api/webhooks/stripe`.
3. Événements écoutés :
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `checkout.session.async_payment_failed`
   - `charge.refunded`
4. Renseigner `STRIPE_WEBHOOK_SECRET`.

Sans `STRIPE_SECRET_KEY`, la réservation est enregistrée en attente et aucun débit n'est effectué : pratique en local, **à ne pas laisser en production**.

Le modèle est : `montantEstime` = prix total du trajet, l'acompte (`brand.acomptePourcent`, 30 %) est calculé au moment du Checkout. Le solde est réglé au chauffeur.

---

## Design system Aura

Le kit Aura est copié dans `src/aura/` (CSS + composants React + PWA). Il ne s'agit pas d'un package npm : vous pouvez modifier les tokens et les composants.

- Direction : **« chauffeur de maître »**, thème clair, vert anglais sur crème. Règles et fichiers : `brand-kit/`.
- Tokens : `app/globals.css` (pont `--aura-*`), `app/maitre.css` (site) et `app/admin/bureau.css` (admin).
- Police : Source Serif 4 partout.
- Composants utilisés : `Card`, `Button`, `Input`, `Select`, `Textarea`, `Sheet`, `BottomTabs`, `Badge`, `EmptyState`, `Skeleton`, `PwaInstallCard`, `Stat`.
- Le shell mobile utilise une tab bar basse ; les écrans admin ont leur propre navigation.

Règles : une seule carte héro par écran, pas de couleur hexadécimale dans les écrans, cibles tactiles ≥ 44 px, `prefers-reduced-motion` respecté.

---

## PWA

- Manifest : `app/manifest.ts`
- Icônes : `public/icons/` (192, 512, maskable, Apple)
- Image Open Graph : `public/og.png`
- Service worker : `public/sw.js` (navigation réseau d'abord, page `/offline`)
- Enregistrement : `components/providers/PwaBridge.tsx`, **production uniquement**

Les assets viennent du kit d'identité `brand-kit/` (logos, favicon, icônes, image OG). Pour les resynchroniser vers `public/` :

```bash
powershell -File scripts/generate-assets.ps1
```

Test : build de production, puis mode avion après installation. Le service worker n'est pas actif en `npm run dev`.

---

## Déploiement Debian (Docker + Caddy)

Sur le serveur, depuis la racine du projet :

```bash
sudo bash scripts/setup-debian.sh
```

- Sans domaine : HTTP sur `http://IP_PUBLIQUE`
- Avec domaine + HTTPS automatique :

```bash
sudo DOMAIN=vtc.tondomaine.fr ACME_EMAIL=toi@email.fr bash scripts/setup-debian.sh
```

Puis pointer un enregistrement DNS **A** vers l'IP du serveur.

Mise à jour :

```bash
sudo bash scripts/update.sh
```

Après le premier lancement, passer `SEED_ON_START=false` dans `.env` (le script d'update le fait).

### Santé du service

```bash
curl https://votre-domaine.fr/api/health
# {"ok":true,"db":"up","timestamp":"..."}
```

Le service `web` de `docker-compose.yml` possède un healthcheck sur cette route.

---

## Architecture

```
app/
├── (public)/          accueil, tarifs, réservation, contact, légal, offline
├── (auth)/            connexion, inscription
├── (client)/          espace client
├── admin/             dashboard, réservations, calendrier, clients
├── api/               auth, réservations, disponibilités, compte, webhooks, health
├── layout.tsx         métadonnées, viewport, PWA, providers
├── manifest.ts        manifest PWA
└── globals.css        tokens + pont Aura

components/
├── admin/             dashboard, tableau des réservations, calendrier
├── auth/              formulaires connexion/inscription
├── client/            profil, annulation
├── home/              hero, devis express, services, avis, FAQ, agenda
├── layout/            header, footer, tab bar mobile
├── legal/             coquille des pages légales
├── reservation/       wizard, calendrier, devis
├── ui/                boutons, alertes, badges, options
└── providers/         session, motion, PWA

lib/
├── dates.ts           conversions Europe/Paris, formats
├── disponibilites.ts  créneaux et occupation
├── quote.ts           grille tarifaire, nuit, acompte
├── reservations.ts    création transactionnelle
├── rate-limit.ts      limite en mémoire
├── stripe.ts          Checkout
└── email.ts           e-mails transactionnels

config/
├── brand.ts           marque, couleurs, contact, acompte
├── tarifs.ts          zones et grille
└── legal.ts           mentions légales (à compléter)
```

---

## Check-list avant mise en ligne

- [ ] `config/brand.ts` : nom, e-mail, téléphone, WhatsApp, ville, zone, réseaux sociaux.
- [ ] `config/legal.ts` : **tous les champs `[À COMPLÉTER]`** (SIRET, carte VTC, assurance, hébergeur, médiateur).
- [ ] `AUTH_SECRET` fort et unique, `ADMIN_PASSWORD` changé.
- [ ] `NEXTAUTH_URL` / `AUTH_URL` = URL publique exacte.
- [ ] Stripe en mode live + webhook testé.
- [ ] `RESEND_API_KEY` + `EMAIL_FROM` sur un domaine vérifié.
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` verts.
- [ ] Test mobile 360 / 390 / 430 px + desktop.
- [ ] Test PWA installée + mode avion.
- [ ] Vérifier le calendrier : ouvrir/fermer une journée, réserver, annuler.
- [ ] Planifier `npm run db:seed` (ou un cron équivalent) pour maintenir la fenêtre de créneaux.
- [ ] Sauvegardes PostgreSQL (`pg_dump` quotidien).
- [ ] Lighthouse : PWA installable, contraste, SEO.

---

## Notes d'exploitation

- Le rate-limit est **en mémoire** : suffisant pour une instance unique. En cas de réplication, remplacer `lib/rate-limit.ts` par Redis/Upstash.
- Les réservations sont créées dans une transaction `Serializable` et revérifient le créneau : deux clients ne peuvent pas réserver le même horaire.
- Les dates sont stockées en UTC et converties en **Europe/Paris** pour l'affichage et les e-mails.
- L'annulation client en ligne ferme **4 h avant** la prise en charge ; l'admin peut annuler sans cette limite.
