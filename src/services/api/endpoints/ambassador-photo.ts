/**
 * Photo de la carte d'ambassadeur (contrat : nouveau.ambassadeurs.moi.photo).
 * Fichier à part : ambassadors.ts dépasse déjà 200 lignes.
 */
import type { AmbassadorMeDTO } from "../contract/domains/ambassadors";
import { request } from "../transport";
import type { ApiResult } from "../transport/types";
import { f, mapped, shape } from "../mappers/core";
import { toAmbassadorMe } from "../mappers/ambassadors";

/** Dossier Cloudinary des photos de carte (liste MEDIA_FOLDERS, accepté aussi par le backend). */
export const AMBASSADOR_PHOTO_FOLDER = "sen_aura_avatars";

export const ambassadorPhotoApi = {
  /** Enregistre l'adresse Cloudinary (https) de la photo de la carte ; `null` la retire (initiales affichées). */
  update(photoUrl: string | null): Promise<ApiResult<{ ambassador: AmbassadorMeDTO | undefined }>> {
    return mapped(
      request("PUT", "/api/v1/ambassadeurs/moi/photo", { body: { photoUrl } }),
      shape({ ambassador: f.obj(toAmbassadorMe) }),
    );
  },
};
