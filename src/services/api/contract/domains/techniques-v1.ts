/**
 * Contrat API — services TECHNIQUES (futur techniques-service) : envoi direct signé des médias vers Cloudinary.
 * Le navigateur demande une signature au serveur, puis envoie le fichier en multipart DIRECTEMENT à Cloudinary
 * (progression réelle) : plus de fichier en base64 dans un corps JSON. Le secret Cloudinary reste sur le serveur.
 * Règles (dossier, type, taille) : ../media.ts (checkMediaUpload), mêmes messages que le backend.
 */
import type { EndpointSpec } from "../endpoints";
import type { MediaKind } from "../media";

/** Corps de POST /api/v1/techniques/medias/signatures. */
export interface MediaSignatureInput {
  folder: string;
  /** Indicatif : le type réel est déduit de `mimeType`. */
  resourceType?: "image" | "video" | "auto";
  filename?: string;
  /** Taille du fichier en octets. */
  size: number;
  mimeType: string;
}

/** Signature d'un envoi direct (paramètres à renvoyer tels quels à Cloudinary). */
export interface MediaSignatureDTO {
  cloudName: string;
  /** Clé publique du compte (jamais le secret). */
  apiKey: string;
  /** Secondes depuis le 1er janvier 1970 (UTC). */
  timestamp: number;
  signature: string;
  folder: string;
  /** Identifiant sans le dossier ; Cloudinary renvoie public_id = « <folder>/<publicId> ». */
  publicId: string;
  resourceType: MediaKind;
  /** https://api.cloudinary.com/v1_1/<cloudName>/<resourceType>/upload. */
  uploadUrl: string;
  maxBytes: number;
}

export const INTEGRATIONS_PATH = "/api/v1/techniques/admin/integrations";

export const TECHNIQUES_V1_ENDPOINTS: EndpointSpec[] = [
  {
    id: "admin.integrations.status",
    method: "GET",
    path: INTEGRATIONS_PATH,
    auth: ["ADMIN"],
    response: "{ encryptionReady: boolean, configuredProviders: string[] }",
    permission: { resource: "techniques.integrations", action: "lire" },
    status: "done",
    owner: "socle",
  },
  {
    id: "admin.integrations.save",
    method: "PUT",
    path: `${INTEGRATIONS_PATH}/{fournisseur}`,
    auth: ["ADMIN"],
    request: "{ configuration: object } — valeurs validées côté serveur et chiffrées en base",
    response: "{ fournisseur: string, configured: boolean } — aucune clé renvoyée",
    errors: [
      { status: 400, when: "Fournisseur ou configuration invalide" },
      { status: 503, when: "INTEGRATIONS_MASTER_KEY absente" },
    ],
    permission: { resource: "techniques.integrations", action: "modifier" },
    status: "done",
    owner: "socle",
  },
  {
    id: "admin.integrations.delete",
    method: "DELETE",
    path: `${INTEGRATIONS_PATH}/{fournisseur}`,
    auth: ["ADMIN"],
    response: "{ fournisseur: string, deleted: boolean }",
    permission: { resource: "techniques.integrations", action: "modifier" },
    status: "done",
    owner: "socle",
  },
  {
    id: "nouveau.techniques.medias.signer",
    method: "POST",
    path: "/api/v1/techniques/medias/signatures",
    auth: "user",
    request:
      "MediaSignatureInput { folder (liste MEDIA_FOLDERS), resourceType?: image|video|auto, filename? ≤ 255, size (octets, entier ≥ 1), mimeType }",
    response:
      "MediaSignatureDTO { cloudName, apiKey, timestamp, signature, folder, publicId, resourceType: image|video|raw, uploadUrl, maxBytes }",
    errors: [
      { status: 400, when: "Dossier non autorisé ou taille invalide" },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Jeton « Voir comme » (écriture)" },
      { status: 413, when: "Image > 10 Mo, vidéo > 50 Mo, PDF > 20 Mo" },
      { status: 415, when: "Type non accepté (jpeg/png/webp/gif, mp4/webm/quicktime, pdf)" },
      { status: 503, when: "Clés Cloudinary absentes de la configuration du serveur" },
    ],
    notes:
      "signature = SHA-1 hexadécimal de « folder=<folder>&public_id=<publicId>&timestamp=<timestamp> » + secret du compte du dossier " +
      "(principal, academy ou commerce). Le navigateur envoie ensuite à uploadUrl, en multipart/form-data : file, api_key, timestamp, " +
      "signature, folder, public_id (XMLHttpRequest, progression réelle) et garde secure_url, public_id, format, bytes, original_filename, " +
      "resource_type. Clés serveur : CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (api/.env.example).",
    status: "done",
    owner: "socle",
  },
];
