/**
 * Factures officielles des commandes du client : une facture est émise par le module documents quand la commande
 * est payée (CommandePayee). On la retrouve par sa source (`sourceId` = numéro de la commande) dans
 * GET /api/v1/documents/documents?type=invoice — jamais de facture construite dans le navigateur.
 */
import { useCallback, useEffect, useState } from "react";
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { documentsApi } from "@/services/api/endpoints/documents";

export function useOrderInvoices(orders: ClientOrderDTO[]) {
  const [bySource, setBySource] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await documentsApi.mine("invoice");
    if (res.ok && res.data) {
      const found = res.data.documents.filter((d) => d.sourceId).map((d) => [d.sourceId!, d.documentId] as const);
      setBySource(new Map(found));
    }
    setLoading(false);
  }, []);

  // Relu quand la liste des commandes change (paiement confirmé, annulation…).
  const signature = orders.map((o) => `${o.id}:${o.paymentStatus}`).join("|");
  useEffect(() => {
    void reload();
  }, [reload, signature]);

  return { invoiceFor: (orderId: string) => bySource.get(orderId), loading };
}

/** Pourquoi le bouton « Facture » est désactivé (aucune facture émise pour cette commande). */
export function missingInvoiceReason(order: ClientOrderDTO, loading: boolean): string {
  if (loading) return "Recherche de la facture…";
  if (order.status === "ANNULEE" && order.paymentStatus !== "SUCCES")
    return "Commande annulée avant paiement : aucune facture n'a été émise.";
  if (order.paymentStatus !== "SUCCES")
    return "La facture officielle est émise dès que SEN AURA TECH a confirmé votre paiement.";
  return "Facture en cours d'émission : actualisez dans un instant.";
}
