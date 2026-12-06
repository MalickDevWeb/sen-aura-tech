/**
 * Encaissements (admin) : actions par ligne — confirmer, paiement reçu en retard (commande annulée), déclarer un
 * échec, annuler, rembourser. Chaque action n'est montrée qu'avec son droit d'équipe.
 */
import React from "react";
import { Ban, CheckCircle2, Clock, RotateCcw, XCircle } from "lucide-react";
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";
import type { DataTableAction } from "@/shared/ui";
import { allowIf } from "../../../hooks/teamGate";
import type { PaymentDialogKind } from "./usePaymentsAdmin";

interface PaymentActionsArgs {
  /** paiements.paiements × valider : confirmer, paiement reçu en retard, rembourser */
  canValidate: boolean;
  /** × modifier : déclarer un échec */
  canEdit: boolean;
  /** × supprimer : annuler */
  canDelete: boolean;
  open: (kind: PaymentDialogKind) => (payment: PaymentDTO) => void;
}

/** Paiement encore ouvert : il peut être confirmé ou annulé. */
const isOpen = (s: PaymentDTO["status"]) => s === "EN_ATTENTE" || s === "ECHOUE";

export const paymentActions = ({
  canValidate,
  canEdit,
  canDelete,
  open,
}: PaymentActionsArgs): DataTableAction<PaymentDTO>[] => [
  allowIf(canValidate, {
    label: "Confirmer",
    icon: <CheckCircle2 className="h-4 w-4" />,
    tone: "primary",
    hidden: (x) => !isOpen(x.status),
    onClick: open("confirm"),
  }),
  // Commande annulée (expirée…) dont l'argent est arrivé quand même : l'API confirme et demande le remboursement.
  allowIf(canValidate, {
    label: "Paiement reçu en retard",
    icon: <Clock className="h-4 w-4" />,
    hidden: (x) => x.status !== "ANNULE" || x.purpose !== "ORDER",
    onClick: open("late"),
  }),
  allowIf(canEdit, {
    label: "Déclarer un échec",
    icon: <XCircle className="h-4 w-4" />,
    tone: "danger",
    hidden: (x) => x.status !== "EN_ATTENTE",
    onClick: open("fail"),
  }),
  allowIf(canDelete, {
    label: "Annuler le paiement",
    icon: <Ban className="h-4 w-4" />,
    tone: "danger",
    hidden: (x) => !isOpen(x.status),
    onClick: open("cancel"),
  }),
  allowIf(canValidate, {
    label: "Rembourser",
    icon: <RotateCcw className="h-4 w-4" />,
    hidden: (x) => x.status !== "CONFIRME" && x.status !== "PARTIELLEMENT_REMBOURSE",
    onClick: open("refund"),
  }),
];
