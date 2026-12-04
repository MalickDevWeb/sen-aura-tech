/** Section « Commissions » : renvoi vers les barèmes datés, taux pas encore utilisés, bonus et délai de retrait. */
import { Percent } from "lucide-react";
import type { SectionDef } from "../../types";
import { MOVED_TO_SCALES, NOT_WIRED } from "./notes";

export const commissionsSection: SectionDef = {
  id: "commissions",
  label: "Commissions",
  icon: Percent,
  description: "Parts prélevées sur les prestations, la boutique, l'Academy et le programme Ambassadeurs.",
  roots: ["commissions"],
  groups: [
    {
      title: "Academy, ambassadeurs, partenaires et retraits",
      description: "Part formateur, commissions des ambassadeurs et des partenaires, minimum et maximum des retraits.",
      note: MOVED_TO_SCALES,
    },
    {
      title: "Taux de commission",
      note: NOT_WIRED,
      fields: [
        {
          kind: "number",
          path: "commissions.proServicesPercent",
          label: "Prestations des pros",
          suffix: "%",
          min: 0,
          max: 100,
        },
        {
          kind: "number",
          path: "commissions.marketplaceVendorPercent",
          label: "Ventes des vendeurs",
          suffix: "%",
          min: 0,
          max: 100,
        },
        {
          kind: "number",
          path: "commissions.enterpriseQuoteMarginPercent",
          label: "Marge projets grands comptes",
          suffix: "%",
          min: 0,
          max: 50,
        },
      ],
    },
    {
      title: "Ambassadeurs",
      note: NOT_WIRED,
      fields: [
        {
          kind: "number",
          path: "commissions.ambassadorWelcomeBonusFCFA",
          label: "Bonus de bienvenue",
          suffix: "FCFA",
          min: 0,
        },
      ],
    },
    {
      title: "Retraits — à venir",
      note: { badge: NOT_WIRED.badge },
      fields: [
        {
          kind: "number",
          path: "commissions.withdrawalProcessingDelayHours",
          label: "Délai de traitement",
          suffix: "heures",
          min: 0,
        },
      ],
    },
  ],
};
