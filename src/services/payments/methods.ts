/**
 * Catalogue UNIQUE des moyens de paiement et de versement (libellés, type).
 * Le contrat d'API emploie deux écritures (« wave » pour les achats, « WAVE » pour les retraits) :
 * `paymentMethod()` les reconnaît toutes, pour que l'affichage soit identique partout.
 */

export type PaymentMethodId = "wave" | "orange_money" | "free_money" | "card" | "cash" | "bank_transfer";

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  label: string;
  /** Paiement mobile (Wave, Orange Money, Free Money) : numéro de téléphone requis */
  mobileMoney: boolean;
}

export const PAYMENT_METHODS: Record<PaymentMethodId, PaymentMethodInfo> = {
  wave: { id: "wave", label: "Wave", mobileMoney: true },
  orange_money: { id: "orange_money", label: "Orange Money", mobileMoney: true },
  free_money: { id: "free_money", label: "Free Money", mobileMoney: true },
  card: { id: "card", label: "Carte bancaire", mobileMoney: false },
  cash: { id: "cash", label: "Espèces", mobileMoney: false },
  bank_transfer: { id: "bank_transfer", label: "Virement bancaire", mobileMoney: false },
};

/** Écritures rencontrées dans le contrat et les anciennes données → identifiant unique. */
const ALIASES: Record<string, PaymentMethodId> = {
  wave: "wave",
  orange_money: "orange_money",
  om: "orange_money",
  orangemoney: "orange_money",
  free_money: "free_money",
  card: "card",
  carte: "card",
  cash: "cash",
  especes: "cash",
  virement: "bank_transfer",
  bank_transfer: "bank_transfer",
};

/** Moyen de paiement à partir de n'importe quelle écriture (« WAVE », « orange_money », « OM »…). */
export function paymentMethod(raw?: string | null): PaymentMethodInfo | undefined {
  const key = (raw || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const id = ALIASES[key];
  return id ? PAYMENT_METHODS[id] : undefined;
}

/** Libellé affichable ; une écriture inconnue est rendue telle quelle. */
export function paymentLabel(raw?: string | null): string {
  return paymentMethod(raw)?.label ?? (raw || "—");
}

/** Moyens proposés à l'achat (boutique, Academy, factures) : paiement mobile au Sénégal. */
export const CHECKOUT_METHODS: PaymentMethodId[] = ["wave", "orange_money"];
