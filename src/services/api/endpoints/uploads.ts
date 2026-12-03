/**
 * Téléversement de médias (Cloudinary en mode http, navigateur en mode démo).
 * Réponses passées par ../mappers/platform.ts.
 */
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toUploadConfig, toUploadResult } from "../mappers/platform";

export const uploadsApi = {
  /** `file` = data URL base64. 400 dossier/format, 413 trop lourd, 415 type refusé. */
  upload(body: { file: string; filename: string; folder: string; resourceType: "image" | "video" | "auto" }) {
    return mapped(request("POST", "/api/upload", { body }), toUploadResult);
  },
  config() {
    return mapped(request("GET", "/api/upload/config"), toUploadConfig);
  },
};
