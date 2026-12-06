/** Sections « Promotions » et « Logistique » (dont le délai pour payer une commande, lu par l'API). */
import { Tag, Truck } from "lucide-react";
import { DEFAULT_SYSTEM_CONFIG } from "@/config/system-config";
import { setAt } from "../../configPath";
import type { SectionDef } from "../../types";
import { NOT_WIRED } from "./notes";

/** Délai pour payer une commande : choix simples, enregistrés en heures (l'API accepte 1 à 720). */
const PAYMENT_DELAY_OPTIONS = [
  { value: "12", label: "12 heures" },
  { value: "24", label: "24 heures (1 jour)" },
  { value: "48", label: "48 heures (2 jours)" },
  { value: "72", label: "3 jours (conseillé)" },
  { value: "120", label: "5 jours" },
  { value: "168", label: "7 jours" },
  { value: "336", label: "14 jours" },
  { value: "720", label: "30 jours" },
];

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
  description: "Délai pour payer, frais de livraison et régions desservies.",
  roots: ["logistics"],
  groups: [
    {
      title: "Commandes non payées",
      fields: [
        {
          kind: "select",
          path: "logistics.unpaidOrderExpiryHours",
          label: "Délai pour payer une commande",
          hint: "Passé ce délai, une commande non payée est annulée automatiquement et ses articles sont remis en vente.",
          options: PAYMENT_DELAY_OPTIONS,
          apply: (config, value) => setAt(config, "logistics.unpaidOrderExpiryHours", Number(value)),
        },
      ],
    },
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
