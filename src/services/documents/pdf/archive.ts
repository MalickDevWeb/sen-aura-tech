/** Archivage en arrière-plan des PDF générés (Cloudinary + registre des documents). */
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { documentsApi } from "@/services/api/endpoints/documents";

/**
 * Archivage du PDF (téléversement puis POST /api/documents/archive). Étape FACULTATIVE : appelée après
 * le téléchargement, sans attente, et ne lève jamais d'erreur — le téléchargement ne dépend jamais d'elle.
 */
export function archivePdfInBackground(
  blob: Blob,
  folder: string,
  documentType: "certificate" | "invoice" | "quote",
  documentId: string,
): void {
  void (async () => {
    try {
      const result = await uploadToCloudinary(blob, folder, "auto");
      if (!result.success || !result.secure_url) return;
      const res = await documentsApi.archive({
        documentType,
        documentId,
        url: result.secure_url,
        publicId: result.public_id,
      });
      if (!res.ok) console.info("[documents] Archivage du PDF non enregistré :", res.error);
    } catch (err) {
      console.info("[documents] Archivage du PDF ignoré :", err);
    }
  })();
}
