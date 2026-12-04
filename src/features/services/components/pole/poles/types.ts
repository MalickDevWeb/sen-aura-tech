/** Pôles : formes des données (offres, estimateurs). */
import type { HeroBanner } from "@/shared/ui";
import type { LucideIcon } from "lucide-react";
import type { PoleType } from "@/services/api/contracts";

export type EstimatorField =
  | { kind: "choice"; id: string; label: string; options: { value: string; label: string; hint?: string }[] }
  | { kind: "range"; id: string; label: string; min: number; max: number; step?: number; unit: string; hint?: string }
  | { kind: "multi"; id: string; label: string; options: string[] };

export type EstimatorValues = Record<string, string | number | string[]>;

export interface EstimatorResult {
  /** Montant HT estimé en FCFA ; absent pour une simple orientation (ex. diagnostic conseil) */
  amountFcfa?: number;
  lines: { label: string; value: string }[];
  /** Objet transmis au formulaire de devis */
  quoteTitle: string;
}

export interface PoleEstimator {
  id: string;
  /** Libellé court (onglet quand le pôle a plusieurs simulateurs) */
  label: string;
  title: string;
  subtitle: string;
  fields: EstimatorField[];
  initial: EstimatorValues;
  /** `fmt` formate un montant FCFA dans la devise choisie par le visiteur */
  compute: (v: EstimatorValues, fmt: (fcfa: number) => string) => EstimatorResult;
  resultLabel: string;
  cta: string;
}

/* ---------------- Pôle ---------------- */

export interface PoleOffer {
  icon: LucideIcon;
  title: string;
  text: string;
}

export interface PoleData {
  pole: PoleType;
  tab: string;
  name: string;
  /** `banner` : visuel de marque 16:9 qui remplace le bandeau photo (il porte déjà son texte). */
  hero: { title: string; tagline: string; text: string; image: string; banner?: HeroBanner };
  offers: { title: string; subtitle: string; items: PoleOffer[] };
  /** Liste complète des prestations (section « checklist ») */
  /** `imageSlot` : emplacement remplaçable depuis l'administration (Visuels du site) */
  expertise: { title: string; subtitle: string; image: string; imageSlot?: string; items: string[] };
  why: { image: string; items: string[] };
  estimators: PoleEstimator[];
  /** `button` : libellé du bouton du bandeau qui fait défiler jusqu'au simulateur */
  estimatorSection: { title: string; subtitle: string; button: string };
  /** Autres espaces du site liés à ce pôle */
  related: { label: string; tab: string }[];
}
