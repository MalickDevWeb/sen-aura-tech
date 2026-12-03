/**
 * Mode démo : envoi direct « vers Cloudinary » simulé dans le navigateur (aucun réseau), après la signature simulée
 * de POST /api/v1/techniques/medias/signatures. Même résultat qu'avant : petit fichier → data URL (survit au
 * rechargement) ; gros fichier → URL d'objet (valable jusqu'au rechargement, pour ne pas saturer le localStorage).
 * Réponse au format de Cloudinary (snake_case), passée ensuite par le même mappeur que la vraie.
 */
import type { MediaSignatureDTO } from "../../contract/domains/techniques-v1";

const PERSISTED_MAX_BYTES = 600 * 1024;
const STEP_MS = 40;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function toDataUrl(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${file.type || "application/octet-stream"};base64,${btoa(binary)}`;
}

export async function simulateDirectUpload(
  file: Blob,
  filename: string,
  sig: MediaSignatureDTO,
  onProgress?: (fraction: number) => void,
): Promise<Record<string, unknown>> {
  for (const fraction of [0.25, 0.5, 0.75, 1]) {
    await wait(STEP_MS);
    onProgress?.(fraction);
  }
  const persisted = file.size <= PERSISTED_MAX_BYTES;
  return {
    secure_url: persisted ? await toDataUrl(file) : URL.createObjectURL(file),
    public_id: `${sig.folder}/${sig.publicId}`,
    format: file.type.split("/")[1] || "bin",
    bytes: file.size,
    original_filename: filename,
    resource_type: sig.resourceType,
    persisted,
  };
}
