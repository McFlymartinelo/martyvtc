/**
 * Version des icônes, ajoutée à leur adresse. Les navigateurs et les applis
 * installées gardent une icône tant que son adresse ne change pas.
 * À incrémenter à chaque changement de logo, avec PRECACHE et VERSION dans public/sw.js.
 */
const VERSION_ICONES = 4;

export function icone(fichier: string): string {
  return `/icons/${fichier}?v=${VERSION_ICONES}`;
}
