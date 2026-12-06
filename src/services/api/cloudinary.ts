import { CV_FOLDER, checkMediaUpload } from "./contract/media";
import type { MediaSignatureDTO, MediaSignatureInput } from "./contract/domains/techniques-v1";
import { communityApi } from "./endpoints/community";
import { uploadsApi } from "./endpoints/uploads";
import type { ApiResult } from "./transport/types";
import { toUploadResult } from "./mappers/platform";
import { sendToCloudinary } from "./media-upload/cloudinary-direct";
import { dataUrlToBlob } from "./media-upload/data-url";
import { shrinkImage } from "./media-upload/shrink-image";

/**
 * Téléversement de médias SEN AURA TECH : envoi direct signé.
 *  1. le serveur vérifie dossier, type et taille puis signe l'envoi (POST /api/v1/techniques/medias/signatures) ;
 *  2. le navigateur envoie le fichier en multipart DIRECTEMENT à Cloudinary, avec la progression réelle.
 * Le secret Cloudinary reste sur le serveur.
 */

export interface CloudinaryUploadResult {
  success: boolean;
  secure_url: string;
  public_id: string;
  format: string;
  bytes: number;
  original_filename: string;
  resource_type: string;
  createdAt: string;
  provider: "cloudinary" | "fallback";
  message?: string;
}

export type UploadProgressCallback = (percent: number, stage: string) => void;

/** Part de la barre de progression avant l'envoi (contrôles + signature). */
const SIGNED_AT = 10;

async function toBlob(fileOrBase64: File | Blob | string): Promise<Blob> {
  if (typeof fileOrBase64 !== "string") return fileOrBase64;
  // Data URL décodée sur place : `fetch("data:…")` est bloqué par la CSP du site (voir data-url.ts).
  if (fileOrBase64.startsWith("data:")) return dataUrlToBlob(fileOrBase64);
  return (await fetch(fileOrBase64)).blob();
}

/** Qui signe l'envoi : la route des comptes connectés par défaut, ou une route publique dédiée (CV). */
type Signer = (input: MediaSignatureInput) => Promise<ApiResult<MediaSignatureDTO>>;

/** Envoie un fichier (ou une data URL) dans `folder` ; ne lève jamais d'erreur (échec → `success: false`). */
export async function uploadToCloudinary(
  fileOrBase64: File | Blob | string,
  folder: string = "sen_aura_tech_uploads",
  resourceType?: "image" | "video" | "auto",
  onProgress?: UploadProgressCallback,
  sign: Signer = uploadsApi.sign,
): Promise<CloudinaryUploadResult> {
  const isVideo =
    resourceType === "video" ||
    (typeof Blob !== "undefined" && fileOrBase64 instanceof Blob && fileOrBase64.type.startsWith("video/")) ||
    (typeof fileOrBase64 === "string" && fileOrBase64.startsWith("data:video/"));
  const filename = typeof File !== "undefined" && fileOrBase64 instanceof File ? fileOrBase64.name : "upload";

  onProgress?.(5, "Préparation du fichier...");

  try {
    // Photo trop lourde réduite avant l'envoi (vidéos, PDF et GIF intacts ; l'original si la réduction échoue)
    const file = isVideo ? await toBlob(fileOrBase64) : await shrinkImage(await toBlob(fileOrBase64));
    const mimeType = file.type.toLowerCase();
    const check = checkMediaUpload({ folder, mimeType, size: file.size });
    if ("error" in check) throw new Error(check.error);

    const signed = await sign({
      folder,
      resourceType: resourceType || (isVideo ? "video" : "auto"),
      filename,
      size: file.size,
      mimeType,
    });
    if (!signed.ok || !signed.data) throw new Error(signed.error || `Envoi refusé (${signed.status})`);
    onProgress?.(SIGNED_AT, "Envoi sécurisé du fichier...");

    const send = sendToCloudinary;
    const raw = await send(file, filename, signed.data, (fraction) =>
      onProgress?.(SIGNED_AT + Math.round(fraction * (99 - SIGNED_AT)), "Envoi sécurisé du fichier..."),
    );
    const uploaded = toUploadResult(raw);
    if (!uploaded.secure_url) throw new Error("Réponse du stockage illisible : le média n'a pas été enregistré.");

    onProgress?.(100, "Média téléversé avec succès !");

    return {
      success: true,
      secure_url: uploaded.secure_url,
      public_id: uploaded.public_id,
      format: uploaded.format || (isVideo ? "mp4" : "jpg"),
      bytes: uploaded.bytes,
      original_filename: uploaded.original_filename || filename,
      resource_type: uploaded.resource_type || (isVideo ? "video" : "image"),
      createdAt: new Date().toISOString(),
      provider: "cloudinary",
      message: "Média envoyé sur Cloudinary CDN avec succès !",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn("Cloudinary upload failed, fallback local:", message);

    onProgress?.(100, "Aperçu local généré !");

    return {
      success: false,
      secure_url: "",
      public_id: `local_${Date.now()}`,
      format: isVideo ? "mp4" : "jpg",
      bytes: 0,
      original_filename: filename,
      resource_type: isVideo ? "video" : "image",
      createdAt: new Date().toISOString(),
      provider: "fallback",
      message: message || "Le fichier n'a pas été stocké.",
    };
  }
}

/**
 * CV d'un visiteur, avec ou sans compte (formulaire « Rejoindre ») : signé par la route publique du recrutement,
 * toujours dans community_cv, PDF seul (10 Mo).
 */
export function uploadCv(file: File, onProgress?: UploadProgressCallback) {
  return uploadToCloudinary(file, CV_FOLDER, "auto", onProgress, ({ size, mimeType, filename }) =>
    communityApi.signCv({ size, mimeType, filename }),
  );
}

export async function checkCloudinaryStatus(): Promise<{
  configured: boolean;
  cloudName?: string;
  provider: string;
}> {
  const res = await uploadsApi.config();
  if (!res.ok || !res.data) return { configured: false, provider: "cloudinary" };
  return {
    configured: res.data.configured,
    cloudName: res.data.cloudName,
    provider: res.data.provider || "cloudinary",
  };
}
