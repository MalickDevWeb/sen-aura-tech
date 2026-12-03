/**
 * Zone de dépôt de fichier → Cloudinary (envoi direct signé, services/api/cloudinary).
 * Une seule implémentation partagée par les formulaires Vendeur, Formateur et Pro.
 *   - mode complet : grande zone pointillée claire, aperçu, remplacer / retirer
 *   - mode `compact` : vignette carrée (galerie, logo, avatar)
 * Progression réelle remontée par uploadToCloudinary ; erreurs affichées avec « Réessayer ».
 */
// Point d'entrée : le code est rangé dans ./CloudinaryDropzone/
export type { CloudinaryDropzoneProps } from "./CloudinaryDropzone/types";
export { CloudinaryDropzone } from "./CloudinaryDropzone/CloudinaryDropzone";
export { default } from "./CloudinaryDropzone/CloudinaryDropzone";
