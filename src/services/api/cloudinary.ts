import { IS_MOCK_API } from "./config";
import { MEDIA_LIMITS, mediaKindForMime } from "./contract/media";
import { uploadsApi } from "./endpoints/uploads";

/**
 * Téléversement de médias SEN AURA TECH.
 * Mode http : via l'API authentifiée vers Cloudinary. Mode démo : le faux serveur applique les mêmes
 * contrôles (type, taille, dossier) et renvoie une URL locale au navigateur.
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

/** Upload un fichier via l'API authentifiée puis Cloudinary. */
export async function uploadToCloudinary(
  fileOrBase64: File | Blob | string,
  folder: string = "sen_aura_tech_uploads",
  resourceType?: "image" | "video" | "auto",
  onProgress?: UploadProgressCallback,
): Promise<CloudinaryUploadResult> {
  const isVideo =
    resourceType === "video" ||
    (fileOrBase64 instanceof File && fileOrBase64.type.startsWith("video/")) ||
    (typeof fileOrBase64 === "string" && fileOrBase64.startsWith("data:video/"));

  onProgress?.(10, "Préparation du fichier...");

  try {
    if (typeof fileOrBase64 !== "string") {
      const mimeType = fileOrBase64.type.toLowerCase();
      const kind = mediaKindForMime(mimeType);
      if (!kind) throw new Error(`Type de fichier non accepté (${mimeType || "inconnu"}).`);
      const maxBytes = MEDIA_LIMITS[kind];
      if (fileOrBase64.size > maxBytes) {
        throw new Error(`Fichier trop volumineux. Limite : ${Math.round(maxBytes / 1024 / 1024)} Mo.`);
      }
    }

    const fileData =
      typeof fileOrBase64 === "string"
        ? fileOrBase64
        : await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(fileOrBase64);
          });

    onProgress?.(30, "Validation sécurisée du fichier...");

    const response = await uploadsApi.upload({
      file: fileData,
      filename: fileOrBase64 instanceof File ? fileOrBase64.name : "upload",
      folder,
      resourceType: resourceType || (isVideo ? "video" : "auto"),
    });

    const cloudJson = response.data;
    if (!response.ok || !cloudJson?.secure_url) {
      throw new Error(response.error || `Upload refusé (${response.status})`);
    }

    onProgress?.(100, "Média téléversé avec succès !");

    return {
      success: true,
      secure_url: cloudJson.secure_url,
      public_id: cloudJson.public_id,
      format: cloudJson.format || (isVideo ? "mp4" : "jpg"),
      bytes: cloudJson.bytes || 0,
      original_filename: cloudJson.original_filename || "upload",
      resource_type: cloudJson.resource_type || (isVideo ? "video" : "image"),
      createdAt: new Date().toISOString(),
      provider: "cloudinary",
      message: IS_MOCK_API
        ? "Média enregistré dans le navigateur (mode démo)."
        : "Média envoyé sur Cloudinary CDN avec succès !",
    };
  } catch (error: any) {
    console.warn("Cloudinary upload failed, fallback local:", error?.message || error);

    onProgress?.(100, "Aperçu local généré !");

    return {
      success: false,
      secure_url: "",
      public_id: `local_${Date.now()}`,
      format: isVideo ? "mp4" : "jpg",
      bytes: 0,
      original_filename: fileOrBase64 instanceof File ? fileOrBase64.name : "upload",
      resource_type: isVideo ? "video" : "image",
      createdAt: new Date().toISOString(),
      provider: "fallback",
      message: error?.message || "Le fichier n'a pas été stocké.",
    };
  }
}

export async function checkCloudinaryStatus(): Promise<{
  configured: boolean;
  cloudName?: string;
  provider: string;
}> {
  const res = await uploadsApi.config();
  if (!res.ok || !res.data) return { configured: false, provider: "cloudinary" };
  return {
    configured: Boolean(res.data.configured),
    cloudName: res.data.cloudName,
    provider: res.data.provider || "cloudinary",
  };
}
