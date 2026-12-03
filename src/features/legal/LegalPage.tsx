/**
 * Pages légales : mentions légales, politique de confidentialité, conditions générales.
 * Les informations de l'entreprise viennent des réglages de l'administration (Paramètres → Informations légales) :
 * un champ vide n'est jamais affiché, aucune valeur n'est inventée.
 * Textes à faire relire par un conseil juridique avant l'ouverture au public.
 * Point d'entrée : le code est rangé dans le dossier LegalPage/.
 */
export type { LegalKind } from "./LegalPage/titles";
export { LegalPage } from "./LegalPage/LegalPage";
