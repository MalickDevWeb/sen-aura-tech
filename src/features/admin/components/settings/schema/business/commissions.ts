/** Section « Commissions » : Academy (appliqué), taux, Ambassadeurs… */
import { Percent } from "lucide-react";
import { setAt } from "../../configPath";
import type { SectionDef } from "../../types";
import { NOT_WIRED } from "./notes";

export const commissionsSection: SectionDef = {
  id: "commissions",
  label: "Commissions",
  icon: Percent,
  description: "Parts prélevées sur les prestations, la boutique, l'Academy et le programme Ambassadeurs.",
  roots: ["commissions"],
  groups: [
    {
      title: "Academy (appliqué)",
      fields: [
        {
          kind: "number",
          path: "commissions.academyTrainerPercent",
          label: "Part des formateurs Academy",
          suffix: "%",
          min: 0,
          max: 100,
          hint: "Appliquée aux honoraires des formateurs (inscriptions payées).",
          apply: (cfg, v) =>
            setAt(
              setAt(cfg, "commissions.academyTrainerPercent", v),
              "commissions.academyPlatformPercent",
              Math.max(0, 100 - Number(v)),
            ),
        },
        {
          kind: "number",
          path: "commissions.academyPlatformPercent",
          label: "Part plateforme Academy",
          suffix: "%",
          readOnly: true,
          hint: "Calculée : 100 % − part formateurs.",
        },
      ],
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
      note: {
        badge: NOT_WIRED.badge,
        text: "Les commissions des ambassadeurs suivent le barème du programme (10 à 20 % selon le montant) ou le taux personnel fixé à la validation de chaque ambassadeur.",
      },
      fields: [
        {
          kind: "number",
          path: "commissions.ambassadorLevel1Percent",
          label: "Niveau 1 — parrainage direct",
          suffix: "%",
          min: 0,
          max: 100,
        },
        {
          kind: "number",
          path: "commissions.ambassadorLevel2Percent",
          label: "Niveau 2 — filleuls",
          suffix: "%",
          min: 0,
          max: 100,
        },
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
      title: "Retraits (minimum appliqué)",
      fields: [
        {
          kind: "number",
          path: "commissions.minWithdrawalAmountFCFA",
          label: "Montant minimum",
          suffix: "FCFA",
          min: 0,
          hint: "Appliqué aux retraits des ambassadeurs, prestataires et formateurs (5 000 FCFA par défaut).",
        },
      ],
    },
    {
      title: "Retraits — à venir",
      note: { badge: NOT_WIRED.badge },
      fields: [
        {
          kind: "number",
          path: "commissions.maxDailyWithdrawalFCFA",
          label: "Plafond quotidien",
          suffix: "FCFA",
          min: 0,
        },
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
