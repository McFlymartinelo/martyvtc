MARTY - KIT D'IDENTITE VISUELLE v1.0 (novembre 2026)
=====================================================

Nom de marque : Marty. Raison sociale et descripteur : Marty VTC.
Aucun slogan n'est associe au logo.

CONTENU
-------
01-logos/   13 SVG (fond transparent, texte vectorise, sans police externe,
            sans image, sans filtre, un identifiant unique par fichier)
02-icons/   7 PNG (icones, favicons, image de partage)
03-guide/   marty-brand-guide.pdf (A4, 22 pages), marty-brand-board.png
04-tokens/  marty-tokens.css
README.txt  ce fichier

MANIFESTE
---------
Fichier                               Format      Dimensions         Fond            Usage
01-logos/marty-logo-horizontal.svg        SVG   179,52 x 48         transparent     Principal, fond sombre
01-logos/marty-logo-horizontal-light.svg  SVG   195,52 x 64         transparent     Principal, fond clair (tuile #070707)
01-logos/marty-logo-stacked.svg           SVG   100,12 x 99,43      transparent     Empile, fond sombre
01-logos/marty-logo-stacked-light.svg     SVG   100,12 x 115,43     transparent     Empile, fond clair
01-logos/marty-symbol.svg                 SVG   48 x 48             transparent     Symbole citron, fond sombre
01-logos/marty-symbol-light.svg           SVG   64 x 64             transparent     Symbole sur tuile, fond clair
01-logos/marty-logo-horizontal-black.svg  SVG   179,52 x 48         transparent     Monochrome noir
01-logos/marty-logo-horizontal-white.svg  SVG   179,52 x 48         transparent     Monochrome blanc
01-logos/marty-logo-stacked-black.svg     SVG   100,12 x 99,43      transparent     Monochrome noir
01-logos/marty-logo-stacked-white.svg     SVG   100,12 x 99,43      transparent     Monochrome blanc
01-logos/marty-symbol-black.svg           SVG   48 x 48             transparent     Monochrome noir
01-logos/marty-symbol-white.svg           SVG   48 x 48             transparent     Monochrome blanc
01-logos/marty-favicon.svg                SVG   64 x 64             tuile #070707   Favicon, M plein sans texte
02-icons/marty-app-icon-1024.png          PNG   1024 x 1024         #070707 plein   Icone iOS / store
02-icons/marty-app-icon-maskable-512.png  PNG   512 x 512           #070707 plein   Android maskable (zone sure 66 %)
02-icons/marty-apple-touch-icon-180.png   PNG   180 x 180           #070707 plein   apple-touch-icon, sans coins arrondis
02-icons/marty-favicon-16.png             PNG   16 x 16             tuile #070707   Controle de lisibilite
02-icons/marty-favicon-32.png             PNG   32 x 32             tuile #070707   Favicon
02-icons/marty-favicon-48.png             PNG   48 x 48             tuile #070707   Favicon
02-icons/marty-og-image-1200x630.png      PNG   1200 x 630          #070707         Partage (Open Graph)
03-guide/marty-brand-board.png            PNG   2400 x 1600        #070707         Planche d'apercu
03-guide/marty-brand-guide.pdf            PDF   A4 (210 x 297 mm), 22 pages       Guide de marque
04-tokens/marty-tokens.css                CSS   -                   -               Variables de marque
Les poids de fichiers sont dans le guide (page 22).

POLICES ET LICENCES
-------------------
Space Grotesk (display 500/600/700) et DM Sans (texte 400/500/700).
Licence SIL Open Font License 1.1 - usage commercial libre.
  https://fonts.google.com/specimen/Space+Grotesk
  https://fonts.google.com/specimen/DM+Sans
Les polices ne sont pas livrees dans ce kit : les logos sont vectorises et
n'en ont pas besoin. L'application les charge deja via next/font/google.
Le wordmark est compose en Space Grotesk 600, interlettrage -0,02 em.
Le profil ICC FOGRA39 utilise pour les valeurs CMJN du guide est
Coated_Fogra39L_VIGC_300 (registre ICC, color.org) ; il n'est pas redistribue.

MAPPING D'INTEGRATION (application martyvtc)
--------------------------------------------
config/brand.ts  logo: "/logo.svg"            <- 01-logos/marty-logo-horizontal.svg
                 (ou marty-symbol.svg si le composant n'affiche que l'icone)
public/logo.svg                               <- marty-symbol.svg (remplace le M plein actuel)
public/icons/icon.svg                         <- 01-logos/marty-favicon.svg
public/icons/maskable-512.png                 <- 02-icons/marty-app-icon-maskable-512.png
public/icons/apple-touch-icon.png             <- 02-icons/marty-apple-touch-icon-180.png
public/icons/icon-512.png, icon-192.png       <- NON LIVRES : reduire marty-app-icon-1024.png
                                                 a 512 et 192 (purpose "any")
public/og.png                                 <- 02-icons/marty-og-image-1200x630.png
app/favicon.ico                               <- NON LIVRE : assembler 16/32/48 PNG en .ico
Tokens : importer 04-tokens/marty-tokens.css ; chaque variable --marty-* est
mise en correspondance avec brand.colors / brand.fonts dans l'en-tete du fichier.

POINTS D'ATTENTION
------------------
- src/aura/aura.css declare encore, par defaut, "Bricolage Grotesque" et
  "Inter Tight" ; app/globals.css les remplace par Space Grotesk et DM Sans.
- aura.css demande des graisses 620 et 650 qui n'existent pas dans les polices
  chargees : elles retombent sur 600 ou 700. Le guide documente 600 et 700.
- app/layout.tsx charge aussi DM Sans 600, hors du perimetre 400/500/700 defini.
- Accent #C6FF3D hors gamme CMJN : voir guide p.9. Aucune equivalence Pantone
  n'est affirmee.
- Texte discret sur fond clair : utiliser #5C5C58 (ajout), pas #8A8A86.
- Les chiffres, montants, references et horaires des maquettes sont des exemples.
