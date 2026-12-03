/**
 * Adaptateur de paiement « serveur » : le backend (paiements-service) choisit lui-même, selon la configuration de
 * l'opérateur faite dans l'administration (Paiements → Moyens de paiement), entre
 *   - AUTOMATIQUE : session de paiement chez Wave / Orange Money → { mode: "redirect", url } ;
 *   - MANUEL : numéro marchand + conversation WhatsApp préremplie → { mode: "manual", url, instructions }.
 * Les écrans n'ont rien à changer quand l'admin passe un opérateur en automatique.
 */
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentDTO, PaymentPurposeCode, PaymentStartDTO } from "@/services/api/contract/domains/payments.schemas";
import type { PaymentGateway, PaymentStatus } from "./gateway";

/** Résultat d'une initiation côté serveur : le paiement (PAY-…) et l'étape suivante. */
export interface ServerPaymentStart {
  ok: boolean;
  payment?: PaymentDTO;
  next?: PaymentStartDTO;
  error?: string;
  status?: number;
}

/** Démarre (ou reprend) le paiement de l'objet ; le montant est celui fixé par le serveur. */
export async function initiateServerPayment(request: {
  purpose: PaymentPurposeCode;
  reference: string;
  method?: string;
  phone?: string;
}): Promise<ServerPaymentStart> {
  const res = await paymentsApi.initiate({
    purpose: request.purpose,
    reference: request.reference,
    method: request.method ?? "wave",
    phone: request.phone || undefined,
  });
  if (!res.ok || !res.data)
    return { ok: false, error: res.error || "Le paiement n'a pas pu démarrer.", status: res.status };
  return { ok: true, payment: res.data.payment, next: res.data.next };
}

/** Statut du paiement vu du commerce (jamais « payé » sans confirmation du serveur). */
export function toGatewayStatus(status?: PaymentDTO["status"]): PaymentStatus {
  if (status === "CONFIRME" || status === "PARTIELLEMENT_REMBOURSE" || status === "REMBOURSE") return "PAYE";
  if (status === "ECHOUE" || status === "ANNULE") return "ECHEC";
  return status === "EN_ATTENTE" ? "EN_ATTENTE" : "INCONNU";
}

export const serverPaymentGateway: PaymentGateway = {
  id: "server",
  async start(request) {
    const r = await initiateServerPayment({ ...request, phone: request.customer.phone });
    if (!r.ok || !r.next) throw new Error(r.error);
    return r.next.mode === "redirect"
      ? { mode: "redirect", url: r.next.url }
      : { mode: "manual", url: r.next.url, instructions: r.next.instructions ?? "" };
  },
  async status(reference) {
    const res = await paymentsApi.get(reference);
    return res.ok ? toGatewayStatus(res.data?.payment.status) : "INCONNU";
  },
};
