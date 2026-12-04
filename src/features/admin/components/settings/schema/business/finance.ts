/** Section « Finance » (les moyens de paiement se règlent dans le menu Paiements). */
import { Coins } from "lucide-react";
import type { SectionDef } from "../../types";
import { MOVED_TO_PAYMENTS, MOVED_TO_SCALES, NOT_WIRED } from "./notes";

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
      title: "Commandes",
      note: NOT_WIRED,
      fields: [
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
      title: "TVA des factures",
      description: "TVA et taux de change figés dans chaque facture émise.",
      note: MOVED_TO_SCALES,
    },
    {
      title: "Immatriculations",
      description: "Affichées dans le pied de page du site.",
      fields: [
        { kind: "text", path: "finance.companyNinea", label: "NINEA" },
        { kind: "text", path: "finance.companyRccm", label: "RCCM" },
      ],
    },
    { title: "Moyens de paiement", note: MOVED_TO_PAYMENTS },
  ],
};
