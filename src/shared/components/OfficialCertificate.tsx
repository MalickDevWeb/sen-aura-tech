/**
 * Certificat officiel SEN AURA TECH — modèle unique (Academy, vérification publique, aperçu formateur / admin).
 *
 * Format fixe A4 paysage : 1123 × 794 px. Aucune classe « responsive » à l'intérieur : le rendu (et donc le PDF,
 * qui en est la photo exacte) est strictement le même sur téléphone, tablette et ordinateur.
 * Décors en SVG, polices intégrées au site (Cinzel, Great Vibes, Playfair Display) : rien ne dépend de l'appareil.
 * Le texte s'adapte au contexte : nom, formation (mots après « avec » en or), date, durée, mention,
 * formateur, icône de la rosette selon le domaine de la formation, QR de vérification.
 */
// Point d'entrée : le code est rangé dans ./OfficialCertificate/
export type { OfficialCertificateData } from "./OfficialCertificate/theme";
export { CERTIFICATE_WIDTH, CERTIFICATE_HEIGHT, certificateVerifyUrl } from "./OfficialCertificate/theme";
export { OfficialCertificate } from "./OfficialCertificate/OfficialCertificate";
