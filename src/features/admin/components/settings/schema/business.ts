/** Sections « Commerce » : Commissions, Finance, Paiements, Promotions, Logistique. */
import { Coins, CreditCard, Percent, Tag, Truck } from "lucide-react";
import { DEFAULT_SYSTEM_CONFIG } from "@/config/system-config";
import { setAt } from "../configPath";
import type { GroupDef, GroupNote, SectionDef } from "../types";

/** Valeurs enregistrées mais lues par aucun module pour l'instant. */
export const NOT_WIRED: GroupNote = {
  badge: "Pas encore utilisé",
  text: "Ces valeurs sont conservées mais ne sont pas encore reprises par les calculs ni les pages de la plateforme.",
};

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

export const promosSection: SectionDef = {
  id: "promos",
  label: "Promotions",
  icon: Tag,
  description: "Code promotionnel en cours et remises automatiques.",
  roots: ["promotions"],
  groups: [
    {
      title: "Code promotionnel",
      note: NOT_WIRED,
      toggle: { kind: "toggle", path: "promotions.promoEnabled", label: "Code actif" },
      fields: [
        { kind: "text", path: "promotions.activePromoCode", label: "Code", transform: (v) => v.toUpperCase() },
        { kind: "number", path: "promotions.promoDiscountPercent", label: "Réduction", suffix: "%", min: 0, max: 100 },
      ],
    },
    {
      title: "Remises automatiques",
      note: { badge: NOT_WIRED.badge },
      fields: [
        {
          kind: "number",
          path: "promotions.firstOrderDiscountPercent",
          label: "Premier achat",
          suffix: "%",
          min: 0,
          max: 100,
        },
        {
          kind: "number",
          path: "promotions.studentAcademyDiscountPercent",
          label: "Étudiants Academy",
          suffix: "%",
          min: 0,
          max: 100,
        },
      ],
    },
  ],
};

export const logisticsSection: SectionDef = {
  id: "logistics",
  label: "Livraison",
  icon: Truck,
  description: "Frais de livraison et régions desservies.",
  roots: ["logistics"],
  groups: [
    {
      title: "Régions desservies",
      description: "Régions proposées dans les filtres de la marketplace et les profils des prestataires.",
      fields: [
        {
          kind: "multi",
          path: "logistics.activeRegions",
          label: "Régions actives",
          options: DEFAULT_SYSTEM_CONFIG.logistics.activeRegions,
        },
      ],
    },
    {
      title: "Frais de livraison",
      note: NOT_WIRED,
      fields: [
        { kind: "number", path: "logistics.dakarDeliveryFeeFCFA", label: "Dakar centre", suffix: "FCFA", min: 0 },
        {
          kind: "number",
          path: "logistics.suburbsDeliveryFeeFCFA",
          label: "Banlieue et Rufisque",
          suffix: "FCFA",
          min: 0,
        },
        { kind: "number", path: "logistics.regionsDeliveryFeeFCFA", label: "Régions", suffix: "FCFA", min: 0 },
        {
          kind: "number",
          path: "logistics.freeShippingThresholdFCFA",
          label: "Livraison gratuite dès",
          suffix: "FCFA",
          min: 0,
        },
      ],
    },
  ],
};
