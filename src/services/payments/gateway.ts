/**
 * Port « PaymentGateway » : lancer le paiement d'une commande, d'une formation ou d'une facture.
 * Les écrans décrivent CE qu'il faut payer (PaymentRequest) ; l'adaptateur décide COMMENT :
 *   - aujourd'hui : message WhatsApp prérempli, paiement confirmé à la main par l'équipe ;
 *   - demain : Wave / Orange Money via le serveur (lien de paiement), sans changer les écrans.
 */
import type { PaymentMethodId } from "./methods";

export type PaymentPurpose = "ORDER" | "EXPRESS_ORDER" | "COURSE" | "INVOICE";

export interface PaymentLine {
  name: string;
  quantity: number;
  priceFCFA: number;
}

export interface PaymentRequest {
  purpose: PaymentPurpose;
  /** Référence métier : commande, inscription, facture */
  reference: string;
  amountFCFA: number;
  method?: PaymentMethodId;
  customer: { name: string; phone?: string };
  /** Intitulé (produit, formation, objet de la facture) */
  description?: string;
  deliveryAddress?: string;
  items?: PaymentLine[];
  /** Niveau d'une formation (affichage) */
  level?: string;
}

/** Ce que l'écran doit faire ensuite. */
export type PaymentStart =
  /** Page de paiement du prestataire (Wave, Orange Money…) */
  | { mode: "redirect"; url: string }
  /** Paiement guidé par un humain : ouvrir la conversation (WhatsApp) avec le message prérempli */
  | { mode: "manual"; url: string; instructions: string };

export type PaymentStatus = "EN_ATTENTE" | "PAYE" | "ECHEC" | "INCONNU";

export interface PaymentGateway {
  /** Identifiant de l'adaptateur (journal, tests) */
  id: string;
  start(request: PaymentRequest): Promise<PaymentStart>;
  /** Suivi du paiement (adaptateurs serveur) ; absent pour le paiement manuel */
  status?(reference: string): Promise<PaymentStatus>;
}
