/** Sections « Promotions » et « Logistique ». */
import { Tag, Truck } from "lucide-react";
import { DEFAULT_SYSTEM_CONFIG } from "@/config/system-config";
import type { SectionDef } from "../../types";
import { NOT_WIRED } from "./notes";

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
