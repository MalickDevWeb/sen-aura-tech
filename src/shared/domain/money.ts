/**
 * Montants en francs CFA (XOF) : toujours des entiers (le FCFA n'a pas de centimes).
 * Fonctions pures — utilisables par les écrans, le faux serveur et à traduire telles quelles dans les services Rust.
 */

/** Montant FCFA entier, positif ou nul. */
export type Fcfa = number & { readonly __unit: "FCFA" };

/** Valide et convertit en montant FCFA (arrondi à l'entier, jamais négatif). */
export function fcfa(value: number | string | null | undefined): Fcfa {
  const n = typeof value === "string" ? Number(value.replace(/[^\d.-]/g, "")) : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0 as Fcfa;
  return Math.round(n) as Fcfa;
}

/** Somme de montants. */
export function sumFcfa(values: Iterable<number>): Fcfa {
  let total = 0;
  for (const v of values) total += fcfa(v);
  return total as Fcfa;
}

/** Prix × quantité. */
export function lineTotal(unitPrice: number, quantity: number): Fcfa {
  return fcfa(fcfa(unitPrice) * Math.max(0, Math.floor(quantity)));
}

/** Part d'un montant (ex. 70 % pour le formateur) — arrondie à l'inférieur : la plateforme garde le reste. */
export function shareOf(amount: number, percent: number): Fcfa {
  const p = Math.min(100, Math.max(0, percent));
  return Math.floor((fcfa(amount) * p) / 100) as Fcfa;
}

/** Décompose un montant TTC en HT + TVA (taux en %, ex. 18). */
export function splitVat(totalTtc: number, vatPercent: number): { ht: Fcfa; vat: Fcfa; ttc: Fcfa } {
  const ttc = fcfa(totalTtc);
  const ht = Math.round(ttc / (1 + vatPercent / 100)) as Fcfa;
  return { ht, vat: (ttc - ht) as Fcfa, ttc };
}

/** Solde disponible = gagné − déjà versé − retraits en attente (jamais négatif). */
export function availableBalance(earned: number, paidOut: number, pending: number): Fcfa {
  return fcfa(Math.max(0, fcfa(earned) - fcfa(paidOut) - fcfa(pending)));
}

/** Vérifie une demande de retrait : `null` si elle est permise, sinon le message (minimum, plafond au solde). */
export function withdrawalError(amount: number, balance: number, minimum = 5000): string | null {
  const a = fcfa(amount);
  if (a < minimum) return `Montant minimum : ${minimum.toLocaleString("fr-FR")} FCFA.`;
  if (a > fcfa(balance)) return "Le montant dépasse votre solde disponible.";
  return null;
}
