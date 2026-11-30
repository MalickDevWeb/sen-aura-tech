/** Téléversement de médias (Cloudinary en mode http, navigateur en mode démo). */
import type { UploadResultDTO } from "../contract/types";
import { request } from "../transport";

export const uploadsApi = {
  /** `file` = data URL base64. 400 dossier/format, 413 trop lourd, 415 type refusé. */
  upload(body: { file: string; filename: string; folder: string; resourceType: "image" | "video" | "auto" }) {
    return request<UploadResultDTO>("POST", "/api/upload", { body });
  },
  config() {
    return request<{ configured: boolean; cloudName?: string; provider?: string }>("GET", "/api/upload/config");
  },
};
