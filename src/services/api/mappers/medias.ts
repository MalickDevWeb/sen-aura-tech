/**
 * Mappeurs des médias (envoi direct signé) : signature du serveur et réponse de Cloudinary.
 * Contrat : contract/domains/techniques-v1.ts (MediaSignatureDTO). La réponse de Cloudinary (snake_case) passe par
 * toUploadResult (./platform), comme l'ancienne réponse de POST /api/upload.
 */
import type { MediaSignatureDTO } from "../contract/domains/techniques-v1";
import type { MediaKind } from "../contract/media";
import { f, mapper } from "./core";

const RESOURCE_TYPES: readonly MediaKind[] = ["image", "video", "raw"];

/** Type de ressource illisible → « image » (l'adresse d'envoi, elle, est toujours celle donnée par le serveur). */
export const toMediaSignature = mapper<MediaSignatureDTO>({
  cloudName: f.str(),
  apiKey: f.str(),
  timestamp: f.num(),
  signature: f.str(),
  folder: f.str(),
  publicId: f.str(),
  resourceType: f.oneOf(RESOURCE_TYPES, "image"),
  uploadUrl: f.str(),
  maxBytes: f.num(),
});
