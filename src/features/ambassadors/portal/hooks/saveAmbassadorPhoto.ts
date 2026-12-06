import { uploadToCloudinary } from "@/services/api/cloudinary";
import { AMBASSADOR_PHOTO_FOLDER, ambassadorPhotoApi } from "@/services/api/endpoints/ambassador-photo";

/** Résultat de l'enregistrement : adresse gardée par le serveur (null = photo retirée), ou message d'erreur. */
export type PhotoSaveResult = { ok: true; photoUrl: string | null } | { ok: false; error: string };

const ECHEC_ENVOI = "La photo n'a pas pu être envoyée. Vérifiez votre connexion puis réessayez.";
const ECHEC_ENREGISTREMENT = "La photo n'a pas pu être enregistrée. Réessayez dans un instant.";

/**
 * Photo de la carte : l'image recadrée (data URL) est envoyée sur Cloudinary, puis son adresse est enregistrée
 * sur la fiche ambassadeur (PUT /api/v1/ambassadeurs/moi/photo). `null` retire la photo.
 */
export async function saveAmbassadorPhoto(source: string | null): Promise<PhotoSaveResult> {
  let photoUrl: string | null = source;
  if (source && !source.startsWith("https://")) {
    const up = await uploadToCloudinary(source, AMBASSADOR_PHOTO_FOLDER, "image");
    if (!up.success || !up.secure_url) return { ok: false, error: up.message || ECHEC_ENVOI };
    photoUrl = up.secure_url;
  }
  const res = await ambassadorPhotoApi.update(photoUrl);
  if (!res.ok) {
    const champ = (res.data as { fieldErrors?: Record<string, string> } | undefined)?.fieldErrors?.photoUrl;
    return { ok: false, error: champ || res.error || ECHEC_ENREGISTREMENT };
  }
  // Seule la fiche renvoyée par le serveur fait foi : une photo envoyée mais absente de la réponse n'est pas gardée
  // (elle disparaîtrait au rechargement), on ne l'annonce donc pas comme enregistrée.
  const saved = res.data?.ambassador?.photoUrl || null;
  if (photoUrl && !saved) return { ok: false, error: ECHEC_ENREGISTREMENT };
  return { ok: true, photoUrl: saved };
}
