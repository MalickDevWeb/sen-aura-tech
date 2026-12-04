/**
 * Téléversement de médias en mode démo : mêmes contrôles (type, taille, dossier) que l'API,
 * mais le fichier reste dans le navigateur. Envoi direct : signature simulée ici, envoi simulé par
 * ../direct-upload.ts. POST /api/upload (data URL) est conservé pour la compatibilité. Petits fichiers → data URL (survit au rechargement) ;
 * gros fichiers → URL d'objet (valable jusqu'au rechargement, pour ne pas saturer le localStorage).
 */
import {
  CV_FOLDER,
  CV_MAX_BYTES,
  MEDIA_FOLDERS,
  MEDIA_LIMITS,
  MEDIA_MIME_TYPES,
  checkCvUpload,
  checkMediaUpload,
  mediaKindForMime,
  storageForFolder,
} from "../../../contract/media";
import { newId } from "../db";
import { fail, ok, type MockRoute } from "../router";
import { str } from "./shared";

const PERSISTED_MAX_BYTES = 600 * 1024;

export const mediaRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/upload/config",
    auth: "public",
    handler: () => ok({ configured: true, provider: "mock", cloudName: "mode-demo" }),
  },
  {
    /** Signature simulée d'un envoi direct (aucune clé : le vrai serveur signe avec CLOUDINARY_API_SECRET). */
    method: "POST",
    path: "/api/v1/techniques/medias/signatures",
    auth: "user",
    handler: (ctx) => {
      const folder = str(ctx.body?.folder, 100);
      const mimeType = str(ctx.body?.mimeType, 100).toLowerCase();
      const check = checkMediaUpload({ folder, mimeType, size: Number(ctx.body?.size) });
      if ("error" in check) return fail(check.status, check.error);
      const resourceType = check.kind;
      return ok({
        cloudName: "mode-demo",
        apiKey: "mode-demo",
        timestamp: Math.floor(Date.now() / 1000),
        signature: newId("SIGNATURE-DEMO"),
        folder,
        publicId: newId("MOCK"),
        resourceType,
        uploadUrl: `mock://cloudinary/mode-demo/${resourceType}/upload`,
        maxBytes: MEDIA_LIMITS[resourceType],
      });
    },
  },
  {
    /** CV d'un visiteur sans compte : dossier imposé, PDF seul (10 Mo). Le vrai serveur limite aussi par adresse IP (429). */
    method: "POST",
    path: "/api/v1/contenu/candidatures-cv/signatures",
    auth: "public",
    handler: (ctx) => {
      const check = checkCvUpload({ mimeType: str(ctx.body?.mimeType, 100), size: Number(ctx.body?.size) });
      if ("error" in check) return fail(check.status, check.error);
      return ok({
        cloudName: "mode-demo",
        apiKey: "mode-demo",
        timestamp: Math.floor(Date.now() / 1000),
        signature: newId("SIGNATURE-DEMO"),
        folder: CV_FOLDER,
        publicId: newId("MOCK"),
        resourceType: "raw",
        uploadUrl: "mock://cloudinary/mode-demo/raw/upload",
        maxBytes: CV_MAX_BYTES,
      });
    },
  },
  {
    method: "POST",
    path: "/api/upload",
    auth: "user",
    handler: async (ctx) => {
      const file = typeof ctx.body?.file === "string" ? ctx.body.file : "";
      const folder = str(ctx.body?.folder, 100) || "sen_aura_tech_uploads";
      const match = /^data:([\w/+.-]+);base64,(.*)$/s.exec(file);
      if (!match) return fail(400, "Fichier invalide (data URL base64 attendue).");
      if (!MEDIA_FOLDERS.has(folder)) return fail(400, "Dossier de destination non autorisé.");

      const mime = match[1].toLowerCase();
      const kind = mediaKindForMime(mime);
      if (!kind) {
        return fail(
          415,
          `Type de fichier non accepté (${mime}). Formats : ${[...MEDIA_MIME_TYPES.image, ...MEDIA_MIME_TYPES.video, ...MEDIA_MIME_TYPES.raw].join(", ")}.`,
        );
      }
      const bytes = Math.floor((match[2].length * 3) / 4);
      if (bytes > MEDIA_LIMITS[kind]) {
        return fail(413, `Fichier trop volumineux. Limite : ${Math.round(MEDIA_LIMITS[kind] / 1024 / 1024)} Mo.`);
      }

      let url = file;
      if (bytes > PERSISTED_MAX_BYTES) {
        const blob = await (await fetch(file)).blob();
        url = URL.createObjectURL(blob);
      }
      const filename = str(ctx.body?.filename) || "upload";
      return ok({
        secure_url: url,
        /** Compte Cloudinary que le backend utilisera pour ce dossier (Academy, boutique, principal) */
        storage: storageForFolder(folder),
        public_id: `${folder}/${newId("MOCK")}`,
        format: mime.split("/")[1] || "bin",
        bytes,
        original_filename: filename,
        resource_type: kind === "raw" ? "raw" : kind,
        persisted: bytes <= PERSISTED_MAX_BYTES,
      });
    },
  },
];
