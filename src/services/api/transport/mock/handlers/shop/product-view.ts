/**
 * Faux serveur (commerce) : forme publique d'un produit (ProduitDto du contrat) et d'une ligne de commande
 * (LigneCommandeDto). Les champs internes (ownerId, status, updatedAt) ne sortent jamais : le backend
 * renvoie exactement les champs du contrat. La note (rating, reviewsCount) n'est émise que si le produit a des
 * avis : la base démo ne stocke pas d'avis produits (les avis portent sur missions, réservations, commandes et
 * formations), on reprend donc la note et le nombre d'avis de démo stockés sur le produit.
 */
export const OFFICIAL_VENDOR_ID = "sat-official";
export const OFFICIAL_VENDOR_NAME = "SEN AURA TECH";

/** Champs de ProduitDto (contrat commerce), dans l'ordre du contrat. */
const PRODUIT_DTO = [
  "id",
  "name",
  "category",
  "brand",
  "priceFCFA",
  "stock",
  "image",
  "mediaType",
  "mainMediaUrl",
  "galleryImages",
  "videoUrl",
  "description",
  "specs",
  "featured",
  "createdAt",
] as const;

/** Note publique : absente (pas de « 0 ») tant que le produit n'a pas d'avis. */
function ratingView(p: any) {
  const rating = Number(p?.rating);
  const reviewsCount = Number(p?.reviewsCount);
  return {
    ...(rating > 0 ? { rating: Math.round(Math.min(rating, 5) * 10) / 10 } : {}),
    ...(rating > 0 && reviewsCount > 0 ? { reviewsCount: Math.round(reviewsCount) } : {}),
  };
}

/** Produit stocké (ou instantané d'une commande) → ProduitDto, vendeur toujours renseigné. */
export function productView(p: any) {
  const view: Record<string, unknown> = {};
  for (const k of PRODUIT_DTO) if (p?.[k] !== undefined) view[k] = p[k];
  return {
    ...view,
    ...ratingView(p),
    vendorId: (p?.vendorId || p?.ownerId || OFFICIAL_VENDOR_ID) as string,
    vendorName: (p?.vendorName || OFFICIAL_VENDOR_NAME) as string,
  } as any;
}

/** Ligne de commande stockée → LigneCommandeDto (total de ligne calculé). */
export function lineView(item: { product: any; quantity: number }) {
  const quantity = Number(item.quantity) || 0;
  return {
    product: productView(item.product),
    quantity,
    lineTotalFCFA: (Number(item.product?.priceFCFA) || 0) * quantity,
  };
}
