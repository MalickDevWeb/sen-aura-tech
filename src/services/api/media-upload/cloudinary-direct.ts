/**
 * Envoi direct d'un fichier à Cloudinary (mode http), avec la signature fournie par le serveur.
 * Multipart (FormData) : le fichier part tel quel, sans conversion en base64. Progression réelle
 * (XMLHttpRequest `upload.onprogress`, que `fetch` ne fournit pas). Le secret Cloudinary n'est jamais ici.
 */
import type { MediaSignatureDTO } from "../contract/domains/techniques-v1";

/** Fraction envoyée, de 0 à 1. */
export type SendProgress = (fraction: number) => void;

/** Délai maximal d'un envoi (une vidéo de 50 Mo sur une connexion lente). */
const UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

/** Champs signés attendus par Cloudinary (mêmes noms que ceux utilisés pour calculer la signature). */
export function cloudinaryFormData(file: Blob, filename: string, sig: MediaSignatureDTO): FormData {
  const form = new FormData();
  form.append("file", file, filename);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  form.append("public_id", sig.publicId);
  return form;
}

function errorMessage(xhr: XMLHttpRequest): string {
  try {
    const detail = (JSON.parse(xhr.responseText) as { error?: { message?: string } })?.error?.message;
    if (detail) return `Cloudinary a refusé le fichier (${detail}).`;
  } catch {
    // réponse non JSON : message générique ci-dessous
  }
  return `Cloudinary a refusé le fichier (erreur ${xhr.status}).`;
}

/** Envoie le fichier à `sig.uploadUrl` ; renvoie la réponse JSON brute de Cloudinary (à passer par un mappeur). */
export function sendToCloudinary(
  file: Blob,
  filename: string,
  sig: MediaSignatureDTO,
  onProgress?: SendProgress,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", sig.uploadUrl);
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(new Error(errorMessage(xhr)));
      try {
        resolve(JSON.parse(xhr.responseText));
      } catch {
        reject(new Error("Réponse de Cloudinary illisible."));
      }
    };
    xhr.onerror = () => reject(new Error("Connexion interrompue pendant l'envoi du fichier. Réessayez."));
    xhr.ontimeout = () => reject(new Error("L'envoi du fichier a pris trop de temps. Réessayez."));
    xhr.send(cloudinaryFormData(file, filename, sig));
  });
}
