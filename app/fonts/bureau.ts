import localFont from "next/font/local";

/*
 * Source Serif 4 (licence OFL), fichiers variables de Google Fonts gardés dans le projet :
 * le build ne télécharge rien. Alphabet latin, plus latin étendu (ł, ő, ș…) chargé à la demande.
 */
const latin = localFont({
  src: [
    { path: "./source-serif-4/latin.woff2", weight: "200 900", style: "normal" },
    { path: "./source-serif-4/latin-italic.woff2", weight: "200 900", style: "italic" },
  ],
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const latinEtendu = localFont({
  src: [
    { path: "./source-serif-4/latin-ext.woff2", weight: "200 900", style: "normal" },
    { path: "./source-serif-4/latin-ext-italic.woff2", weight: "200 900", style: "italic" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

/** Valeur de --font-bureau. Le latin étendu passe devant : il ne couvre que ses propres caractères. */
export const policeBureau = `${latinEtendu.style.fontFamily}, ${latin.style.fontFamily}`;
