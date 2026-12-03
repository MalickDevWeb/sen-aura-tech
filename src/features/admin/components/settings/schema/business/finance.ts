/** Sections « Finance » et « Paiements » (passerelles de paiement). */
import { Coins, CreditCard } from "lucide-react";
import type { GroupDef, SectionDef } from "../../types";
import { NOT_WIRED } from "./notes";

export const financeSection: SectionDef = {
  id: "finance",
  label: "Finance et taxes",
  icon: Coins,
  description: "Taux de change, TVA et immatriculations légales.",
  roots: ["finance"],
  groups: [
    {
      title: "Devises",
      description: "Le taux euro sert à convertir les prix quand le visiteur choisit l'euro dans l'en-tête.",
      fields: [
        {
          kind: "number",
          path: "finance.eurExchangeRate",
          label: "1 EUR en FCFA",
          suffix: "FCFA",
          min: 0,
          step: 0.001,
        },
        {
          kind: "number",
          path: "finance.usdExchangeRate",
          label: "1 USD en FCFA",
          suffix: "FCFA",
          min: 0,
          step: 0.001,
          hint: "Pas encore utilisé.",
        },
      ],
    },
    {
      title: "Taxes et commandes",
      note: NOT_WIRED,
      fields: [
        { kind: "number", path: "finance.vatTaxPercent", label: "TVA", suffix: "%", min: 0, max: 100 },
        {
          kind: "number",
          path: "finance.minOrderAmountFCFA",
          label: "Montant minimum de commande",
          suffix: "FCFA",
          min: 0,
        },
      ],
    },
    {
      title: "Immatriculations",
      description: "Affichées dans le pied de page du site.",
      fields: [
        { kind: "text", path: "finance.companyNinea", label: "NINEA" },
        { kind: "text", path: "finance.companyRccm", label: "RCCM" },
      ],
    },
  ],
};

const gateway = (
  key: "wave" | "orangeMoney" | "bankTransfer",
  title: string,
  account: string,
  merchant?: string,
): GroupDef => ({
  title,
  note: { badge: NOT_WIRED.badge },
  toggle: { kind: "toggle", path: `paymentGateways.${key}.enabled`, label: "Activé" },
  fields: [
    { kind: "text", path: `paymentGateways.${key}.accountNumber`, label: account, wide: !merchant },
    ...(merchant ? [{ kind: "text" as const, path: `paymentGateways.${key}.merchantName`, label: merchant }] : []),
  ],
});

export const paymentsSection: SectionDef = {
  id: "payments",
  label: "Moyens de paiement",
  icon: CreditCard,
  description:
    "Coordonnées des moyens de paiement. Les règlements mobiles sont aujourd'hui validés par le canal WhatsApp officiel.",
  roots: ["paymentGateways"],
  groups: [
    gateway("wave", "Wave", "Numéro Wave", "Nom du marchand"),
    gateway("orangeMoney", "Orange Money", "Numéro marchand", "Nom du compte"),
    gateway("bankTransfer", "Virement bancaire", "IBAN / RIB"),
  ],
};
