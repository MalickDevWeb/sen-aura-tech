/** Contrat API, domaine b : propriétaire, erreurs communes et règles de validation des produits. */
import type { EndpointError } from "../../endpoints";

export const B = "b-boutique-marketplace-vendeur" as const;
export const E401: EndpointError = { status: 401, when: "Pas de session valide" };
export const E403_ROLE: EndpointError = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
export const E400_FIELDS: EndpointError = {
  status: 400,
  when: "Corps invalide → { error, fieldErrors: { champ: message } }",
};

export const PRODUCT_RULES =
  "Règles : name 2–160 car. ; category 2–150 ; brand ≤ 80 ; priceFCFA entier 1–100 000 000 ; stock entier 0–100 000 ; " +
  "mainMediaUrl = https://…, chemin /…, data:image|video/…;base64 (démo) ou blob: (démo), ≤ 1,5 Mo de texte ; " +
  "mediaType image|video ; galleryImages ≤ 3 médias ; description ≤ 5000 (retours à la ligne permis) ; " +
  "specs ≤ 20 paires (clé ≤ 60, valeur ≤ 200). Alias acceptés : title→name, price→priceFCFA, image/imageUrl→mainMediaUrl. " +
  "Clés inconnues ignorées (ownerId, vendorId, id…).";
