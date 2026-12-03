export type LegalKind = "mentions_legales" | "confidentialite" | "conditions_generales";

export const TITLES: Record<LegalKind, string> = {
  mentions_legales: "Mentions légales",
  confidentialite: "Politique de confidentialité",
  conditions_generales: "Conditions générales d'utilisation et de vente",
};
