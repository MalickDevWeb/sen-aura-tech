/**
 * Boutique & ventes : actions par ligne des commandes (paiement reçu, paiement reçu en retard, expédition, livraison,
 * annulation).
 */
import React from "react";
import { Ban, CheckCircle2, Clock, PackageCheck, Truck } from "lucide-react";
import type { AdminOrderUpdateDTO } from "@/services/api/contract/domains/shop.types";
import { formatCurrency } from "@/config/constants";
import type { DataTableAction } from "@/shared/ui";
import { allowIf } from "../../../hooks/teamGate";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { canMoveTo } from "./columns";

interface OrderActionsArgs {
  confirm: ReturnType<typeof useAdminConfirm>["confirm"];
  updateOrder: (o: any, change: AdminOrderUpdateDTO, done: string) => Promise<void>;
  currency: "FCFA" | "EUR";
  /** Droit affiché (espace « Équipe ») : commerce.commandes × modifier (PUT de la commande) */
  canEdit: boolean;
}

/** Paiement Wave / Orange Money confirmé à la main, statut logistique : jamais automatique. */
export const orderActions = ({ confirm, updateOrder, currency, canEdit }: OrderActionsArgs): DataTableAction<any>[] => [
  allowIf(canEdit, {
    label: "Confirmer le paiement",
    icon: <CheckCircle2 className="h-4 w-4" />,
    tone: "primary",
    hidden: (o) => o.paymentStatus === "SUCCES" || o.status === "ANNULEE",
    onClick: (o) =>
      confirm({
        title: "Confirmer le paiement ?",
        message: `Confirmez uniquement si le paiement de ${formatCurrency(o.totalFCFA, currency)} (réf. ${o.id}) a bien été reçu.`,
        confirmLabel: "Paiement reçu",
        onConfirm: () => updateOrder(o, { paymentStatus: "SUCCES" }, `Paiement de la commande #${o.id} confirmé.`),
      }),
  }),
  // Commande annulée (expirée…) mais payée quand même : l'API garde la commande annulée et met le paiement dans
  // « Remboursements à faire » (elle n'est jamais rouverte : stock déjà remis en vente).
  allowIf(canEdit, {
    label: "Paiement reçu en retard",
    icon: <Clock className="h-4 w-4" />,
    hidden: (o) => o.status !== "ANNULEE" || o.paymentStatus === "SUCCES",
    onClick: (o) =>
      confirm({
        title: "Paiement reçu après l'annulation ?",
        message: `Confirmez seulement si les ${formatCurrency(o.totalFCFA, currency)} de la commande #${o.id} ont bien été reçus. La commande reste annulée : le paiement passera « À rembourser » dans Paiements. Remboursez le client ou proposez-lui de repasser commande.`,
        confirmLabel: "Paiement reçu en retard",
        onConfirm: () =>
          updateOrder(
            o,
            { paymentStatus: "SUCCES" },
            `Paiement de la commande #${o.id} noté : la commande reste annulée, remboursez le client (Paiements → filtre « À rembourser »).`,
          ),
      }),
  }),
  allowIf(canEdit, {
    label: "Marquer expédiée",
    icon: <Truck className="h-4 w-4" />,
    hidden: (o) => o.paymentStatus !== "SUCCES" || o.status === "EXPEDIEE" || !canMoveTo(o, "EXPEDIEE"),
    onClick: (o) => updateOrder(o, { status: "EXPEDIEE" }, `Commande #${o.id} expédiée.`),
  }),
  allowIf(canEdit, {
    label: "Marquer livrée",
    icon: <PackageCheck className="h-4 w-4" />,
    hidden: (o) => o.paymentStatus !== "SUCCES" || !canMoveTo(o, "LIVREE"),
    onClick: (o) => updateOrder(o, { status: "LIVREE" }, `Commande #${o.id} livrée.`),
  }),
  allowIf(canEdit, {
    label: "Annuler",
    icon: <Ban className="h-4 w-4" />,
    tone: "danger",
    // Une commande expédiée, livrée ou déjà annulée ne s'annule plus
    hidden: (o) => !canMoveTo(o, "ANNULEE"),
    onClick: (o) =>
      confirm({
        title: "Annuler cette commande ?",
        message: `La commande #${o.id} de ${o.userName || "ce client"} sera annulée.`,
        danger: true,
        confirmLabel: "Annuler la commande",
        onConfirm: () => updateOrder(o, { status: "ANNULEE" }, `Commande #${o.id} annulée.`),
      }),
  }),
];
