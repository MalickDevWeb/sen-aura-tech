/**
 * Médias : signature d'un envoi direct vers Cloudinary et configuration publique du stockage.
 * Le fichier lui-même ne passe pas par l'API (voir ../cloudinary.ts). Réponses passées par ../mappers/.
 */
import type { MediaSignatureInput } from "../contract/domains/techniques-v1";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toMediaSignature } from "../mappers/medias";
import { toUploadConfig } from "../mappers/platform";

export const uploadsApi = {
  /** POST /api/v1/techniques/medias/signatures — 400 dossier/taille, 413 trop lourd, 415 type refusé, 503 clés absentes. */
  sign(body: MediaSignatureInput) {
    return mapped(request("POST", "/api/v1/techniques/medias/signatures", { body }), toMediaSignature);
  },
  config() {
    return mapped(request("GET", "/api/upload/config"), toUploadConfig);
  },
};
