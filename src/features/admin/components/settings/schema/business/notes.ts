import type { GroupNote } from "../../types";

/** Valeurs enregistrées mais lues par aucun module pour l'instant. */
export const NOT_WIRED: GroupNote = {
  badge: "Pas encore utilisé",
  text: "Ces valeurs sont conservées mais ne sont pas encore reprises par les calculs ni les pages de la plateforme.",
};

/** Valeurs devenues des barèmes datés (Paramètres → Barèmes) : plus saisies ici. */
export const MOVED_TO_SCALES: GroupNote = {
  badge: "Barème daté",
  text: "Ces taux et limites sont désormais des barèmes datés : Paramètres → onglet « Barèmes ». Chaque changement y est une nouvelle version qui prend effet à une date choisie, sans toucher à ce qui existe déjà.",
};

/** Moyens de paiement : configurés dans l'onglet admin Paiements (plus dans les Paramètres). */
export const MOVED_TO_PAYMENTS: GroupNote = {
  badge: "Onglet Paiements",
  text: "Wave et Orange Money (activation, mode manuel ou automatique, numéro marchand) se configurent dans le menu « Paiements », onglet « Moyens de paiement ».",
};
