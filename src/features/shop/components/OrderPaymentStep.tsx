/**
 * Règlement d'une commande confirmée par le serveur : l'étape de paiement partagée (PaymentStep), avec le moyen
 * choisi à la commande. Le mode (manuel ou page de l'opérateur) vient de la configuration de l'administration.
 */
import React from "react";
import type { CheckoutResponseDTO } from "@/services/api/contract/domains/shop.types";
import { getSession } from "@/shared/shell";
import { PaymentStep } from "@/shared/components/payment";

export const OrderPaymentStep: React.FC<{ result: CheckoutResponseDTO; express?: boolean }> = ({ result, express }) => (
  <PaymentStep
    purpose={express ? "EXPRESS_ORDER" : "ORDER"}
    reference={result.order.id}
    amountFCFA={result.payment.amountFCFA || result.order.totalFCFA}
    defaultMethod={result.payment.method}
    // Commande sans compte : le téléphone de la commande permet d'initier puis de suivre le paiement.
    phone={getSession().isLoggedIn ? undefined : result.order.customerPhone}
  />
);
