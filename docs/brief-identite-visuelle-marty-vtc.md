# Brief — Identité visuelle Marty VTC

## Mission

Tu es directeur artistique et designer de marque. Crée une identité visuelle complète et livrable pour **Marty VTC**, application web/PWA de réservation de VTC à Paris et en Île-de-France (CDG, Orly, Beauvais). Tu dois produire un système de marque utilisable par des développeurs et des imprimeurs, pas une simple proposition esthétique.

## Le produit

Marty VTC est un chauffeur privé indépendant. Le client réserve en direct un trajet ville, un transfert aéroport ou une mise à disposition. Il voit un tarif par zone, règle un acompte, reçoit une confirmation et peut suivre son vol. L'espace admin gère le calendrier, les réservations et les clients. Le site est une PWA dark-first, mobile-first, avec une interface client et une interface admin.

La marque doit exprimer : trajet direct, ponctualité, discrétion, précision, premium sans ostentation. Elle doit fonctionner sur écran sombre, sur fond clair (documents, factures) et en impression monochrome. Le contexte concurrentiel est celui des applications de VTC et des chauffeurs privés : la différence doit venir de la directeté et du premium, pas des codes génériques des plateformes.

## Socle verrouillé (existant, à respecter)

- **Nom** : le nom de marque s'écrit **Marty** (M majuscule, reste en minuscules). **Marty VTC** est la raison sociale et un descripteur, avec un espace. Ne jamais écrire « MartyVTC » dans le logo. Aucun slogan ne doit être créé. La baseline existante « Le trajet, sans le théâtre. » peut illustrer les exemples d'interface, mais jamais le logo.
- **Couleurs de base**, déjà câblées dans l'application : fond `#070707`, surface `#101010`, surface élevée `#161616`, bordure `#242424`, accent `#C6FF3D`, texte sur accent `#0A0A0A`, encre claire `#F4F1EA`, texte discret `#8A8A86`, danger `#FF4D4D`. L'accent et le fond ne changent pas. Tu peux ajouter des neutres ou une teinte de support, mais tu dois les documenter et justifier leur rôle.
- **Typographies** : **Space Grotesk** pour le display (500/600/700), **DM Sans** pour le texte et l'interface (400/500/700). Google Fonts, licence SIL OFL 1.1 : <https://fonts.google.com/specimen/Space+Grotesk> et <https://fonts.google.com/specimen/DM+Sans>. Ne propose pas de police payante. Indique les fallbacks système et les réglages de graisse, casse, interlettrage et interlignage réellement utilisés.
- **Style** : plat, géométrique, contraste élevé. Pas de dégradés, d'ombres, de textures, de 3D ni de détails fins. Le système doit rester lisible à 16 px et en monochrome.

## Symbole

Crée un symbole distinctif, simple et mémorable, lié au VTC et au déplacement : route ou trajectoire, mouvement, compteur ou chrono, repère de localisation, arrivée ou envol, ou un **M** monogramme construit par le trajet. Une seule idée forte, dessinée sur une grille géométrique, avec des angles et des rayons cohérents.

Il doit fonctionner seul, avec le wordmark, en positif et négatif, sur fond clair et sombre, en noir et blanc, et dans un carré avec masque iOS/Android. Évite : volant, damier de taxi, silhouette de voiture, pin + voiture, aéroport générique, couronne, lettre dans un rond générique, effets 3D.

Le symbole final doit être un vrai vecteur construit, pas une image générée puis vectorisée.

## Déclinaisons à produire

Chaque fichier est indépendant, téléchargeable séparément, avec un nom explicite. La planche d'aperçu ne remplace aucun fichier.

### Logos SVG

Fond transparent, texte vectorisé, sans dépendance de police externe, `viewBox` propre, IDs uniques :

1. `marty-logo-horizontal.svg` — symbole + « Marty », version principale pour fond sombre.
2. `marty-logo-horizontal-light.svg` — version pour fond clair.
3. `marty-logo-stacked.svg` — compact ou empilé pour fond sombre.
4. `marty-logo-stacked-light.svg` — version pour fond clair.
5. `marty-symbol.svg` — symbole seul, couleur accent, fond transparent.
6. `marty-symbol-light.svg` — symbole seul pour fond clair.
7. `marty-logo-horizontal-black.svg`, `marty-logo-horizontal-white.svg` — monochromes.
8. `marty-logo-stacked-black.svg`, `marty-logo-stacked-white.svg` — monochromes.
9. `marty-symbol-black.svg`, `marty-symbol-white.svg` — monochromes, fond transparent.
10. `marty-favicon.svg` — simplification sans texte, lisible à 16 px.

### Icônes PNG

- `marty-app-icon-1024.png` — 1024 × 1024 px, carré, fond plein sans transparence, symbole dans la zone sûre : contenu clé dans les 80 % centraux, aucun texte, aucun détail inférieur à 8 px à 1024.
- `marty-app-icon-maskable-512.png` — 512 × 512 px, fond plein, zone sûre circulaire de 66 % (contenu clé dans un cercle de 338 px de diamètre), pour Android.
- `marty-apple-touch-icon-180.png` — 180 × 180 px, fond plein, sans transparence, sans coins arrondis ajoutés (iOS les applique).
- `marty-favicon-16.png`, `marty-favicon-32.png`, `marty-favicon-48.png` — contrôle de lisibilité à taille réelle.
- `marty-og-image-1200x630.png` — 1200 × 630 px, pour les partages, logo et fond de marque, sans slogan inventé.

### Planche et guide

- `marty-brand-board.png` — planche d'aperçu 2400 × 1600 px, montrant le système, pas un collage de variantes à la place des fichiers.
- `marty-brand-guide.pdf` — guide A4 portrait, 210 × 297 mm, 16 à 24 pages, images 300 dpi, polices embarquées, sRGB, texte sélectionnable.

### Code

- `marty-tokens.css` — variables CSS reprenant exactement les couleurs, rayons, espacements et familles ci-dessus, avec un commentaire indiquant la correspondance avec `config/brand.ts`.
- `README.txt` — manifeste, licences, mapping d'intégration.

## Guide de marque — contenu obligatoire

1. **Concept et intention** : trois mots, ce que le symbole représente, ce qu'il évite, et pourquoi il fonctionne à petite taille.
2. **Système de logo** : horizontal, empilé, symbole, icône, favicon ; cas d'usage exacts ; versions claire et sombre ; monochromes. Explique quand utiliser « Marty » seul et quand ajouter le descripteur « VTC ».
3. **Couleurs** : tableau avec rôle, HEX, RGB (0–255), CMJN (valeurs exactes pour le profil Coated FOGRA39, en précisant le profil), Pantone si pertinent. Inclus les ratios de contraste mesurés (WCAG 2.2) et les combinaisons autorisées ou interdites. Ne donne pas de valeurs approximatives.
4. **Typographies** : familles, graisses, usages, tailles, interlignage, interlettrage, fallbacks, sources et licences. Précise que l'accent `#C6FF3D` ne doit jamais servir de couleur de texte sur blanc (contraste insuffisant) et que le texte sur accent est `#0A0A0A`.
5. **Construction et règles** : grille du symbole, zone de protection (x = hauteur du symbole ; 0,5x minimum sur les quatre côtés), tailles minimales : horizontal 120 px / 32 mm, empilé 88 px / 24 mm, symbole 24 px / 8 mm, favicon 16 px. Placement, alignement, marges, fonds autorisés. Si tu modifies ces valeurs, justifie et garde-les cohérentes partout.
6. **Fonds et contrastes** : fonds autorisés (`#070707`, `#101010`, `#161616`, `#F4F1EA`, `#FFFFFF`), règles de lisibilité, comportement sur photo (voile ou bloc de couleur), seuils AA.
7. **Usages interdits** : étirement, rotation, recolorisation hors palette, contour, ombre, dégradé, effet 3D, texte ajouté, symbole recadré, logo sur fond chargé, version basse résolution, mot « VTC » collé au wordmark. Montre chaque cas avec un visuel et une croix rouge, pas seulement une liste.
8. **Applications** : icône iOS et Android avec test de masque ; interface web (hero de réservation avec départ, arrivée, date, passagers et carte de prix « Paris → CDG ») ; écran mobile de réservation ou de confirmation ; si possible un écran admin (calendrier). Utilise le dark-first, les surfaces et l'accent de la palette. Les maquettes doivent ressembler au produit, pas à des affiches.
9. **Manifeste des fichiers** : nom, format, dimensions, fond, usage, poids. Il doit correspondre exactement aux fichiers livrés.

## Livraison

- Crée une archive `marty-brand-kit.zip` contenant `01-logos/`, `02-icons/`, `03-guide/`, `04-tokens/` et `README.txt`.
- Fournis chaque fichier séparément en plus du ZIP.
- Vérifie réellement chaque fichier : ouverture du SVG dans un navigateur, dimensions PNG, pages du PDF, contenu du ZIP, correspondance entre le guide et les logos. Ne présente jamais une image d'aperçu ou une description comme un fichier exporté.
- Si ton interface ne peut pas créer de fichiers ou de liens de téléchargement, dis-le explicitement et propose le meilleur format réellement disponible. Ne prétends pas avoir livré un fichier que tu n'as pas créé.
- Avant de terminer, donne un tableau de contrôle : fichier → existe → format → dimensions → test effectué.

## Critères d'acceptation

- Favicon lisible à 16 px ; symbole reconnaissable à 24 px.
- Icône 1024 testée avec masque circulaire, squircle iOS et masque Android 66 %.
- Versions monochromes propres en impression laser noir et blanc.
- Contrastes AA vérifiés ; aucun texte accent sur blanc.
- Tous les SVG sans police externe, sans image embarquée, sans filtre.
- Guide cohérent avec les fichiers, valeurs exactes, aucune approximation.
- Nom « Marty » orthographié correctement partout ; aucun slogan inventé.
