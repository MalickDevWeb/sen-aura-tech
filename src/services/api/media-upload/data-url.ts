/**
 * Data URL (photo recadrée sur un canvas…) → Blob, décodée ici sans `fetch` : la politique de contenu du site
 * (`connect-src`, voir src/config/securityHeaders.ts) n'autorise pas `data:`, et `fetch("data:…")` y échoue avec
 * « Failed to fetch » : la photo n'était alors ni envoyée sur Cloudinary ni enregistrée.
 */
export function dataUrlToBlob(dataUrl: string): Blob {
  const virgule = dataUrl.indexOf(",");
  if (!dataUrl.startsWith("data:") || virgule < 0) throw new Error("Image illisible : choisissez un autre fichier.");
  const entete = dataUrl.slice("data:".length, virgule);
  const type = entete.split(";")[0] || "application/octet-stream";
  const donnees = dataUrl.slice(virgule + 1);
  if (!entete.endsWith(";base64")) return new Blob([decodeURIComponent(donnees)], { type });
  const binaire = atob(donnees);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return new Blob([octets], { type });
}
