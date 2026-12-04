/**
 * Barèmes datés « montants » : retraits par origine, TVA et taux de change, prix des formules d'abonnement.
 * Schémas et messages : contract/domains/baremes.schemas.ts (mêmes règles que le faux serveur et le backend).
 */
import React from "react";
import {
  baremeFiscalSchema,
  baremeReversementSchema,
  SCALE_MESSAGES,
  tarifFormuleSchema,
  type BaremeFiscalDTO,
  type BaremeReversementDTO,
  type PayoutOrigin,
  type TarifFormuleDTO,
} from "@/services/api/contract/domains/baremes.schemas";
import { PAYOUT_ORIGINS } from "@/services/api/contract/domains/payments.schemas";
import { baremesApi } from "@/services/api/endpoints/baremes";
import { Select } from "@/shared/ui";
import type { ScaleDefinition } from "../types";
import { fcfa, num, NumberField, pct, text } from "./fields";

const ORIGIN_LABELS: Record<PayoutOrigin, string> = {
  ACADEMY: "Formateurs Academy",
  PRESTATIONS: "Prestataires",
  AMBASSADEURS: "Ambassadeurs",
  PARTENAIRES: "Partenaires",
};

export const payoutScale: ScaleDefinition<BaremeReversementDTO> = {
  id: "reversement",
  resource: "paiements.baremes",
  label: "Retraits",
  description:
    "Montants minimum et maximum d'une demande de retrait, par origine. Une demande déjà faite garde les limites de sa version.",
  scopes: {
    label: "Origine",
    options: PAYOUT_ORIGINS.map((id) => ({ id, label: ORIGIN_LABELS[id] })),
    of: (v) => v.origin,
  },
  values: [
    { header: "Minimum", render: (v) => fcfa(v.minimumFCFA) },
    { header: "Maximum par demande", render: (v) => fcfa(v.maximumFCFA) },
    { header: "Demandes en attente", render: (v) => (v.singlePending ? "Une seule à la fois" : "Plusieurs possibles") },
  ],
  list: () => baremesApi.reversement.list(),
  publish: baremesApi.reversement.publish,
  schema: baremeReversementSchema,
  initial: (c) => ({
    minimumFCFA: c?.minimumFCFA ?? "",
    maximumFCFA: c?.maximumFCFA ?? "",
    singlePending: c?.singlePending ? "1" : "0",
  }),
  toInput: (v, m) => ({
    origin: m.scope,
    minimumFCFA: num(v.minimumFCFA),
    maximumFCFA: num(v.maximumFCFA),
    singlePending: v.singlePending === "1",
    validFrom: m.validFrom,
  }),
  Fields: (p) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <NumberField {...p} name="minimumFCFA" label="Minimum" suffix="FCFA" />
      <NumberField {...p} name="maximumFCFA" label="Maximum par demande" suffix="FCFA" />
      <Select
        name="singlePending"
        label="Demandes en attente"
        className="sm:col-span-2"
        value={text(p.values.singlePending)}
        options={[
          { value: "0", label: "Plusieurs demandes possibles" },
          { value: "1", label: "Une seule demande en attente à la fois" },
        ]}
        onChange={(e) => p.set("singlePending", e.target.value)}
      />
    </div>
  ),
  pastMessage: SCALE_MESSAGES.reversement.past,
};

export const fiscalScale: ScaleDefinition<BaremeFiscalDTO> = {
  id: "fiscal",
  resource: "documents.baremes",
  label: "TVA et taux de change",
  description: "TVA et taux de conversion appliqués aux factures. Une facture émise garde les taux de sa version.",
  values: [
    { header: "TVA", render: (v) => pct(v.vatRate) },
    { header: "1 EUR", render: (v) => fcfa(v.eurRateFCFA) },
    { header: "1 USD", render: (v) => fcfa(v.usdRateFCFA) },
  ],
  list: () => baremesApi.fiscal.list(),
  publish: baremesApi.fiscal.publish,
  schema: baremeFiscalSchema,
  initial: (c) => ({ vatRate: c?.vatRate ?? "", eurRateFCFA: c?.eurRateFCFA ?? "", usdRateFCFA: c?.usdRateFCFA ?? "" }),
  toInput: (v, m) => ({
    validFrom: m.validFrom,
    vatRate: num(v.vatRate),
    eurRateFCFA: num(v.eurRateFCFA),
    usdRateFCFA: num(v.usdRateFCFA),
  }),
  Fields: (p) => (
    <div className="grid gap-4 sm:grid-cols-3">
      <NumberField {...p} name="vatRate" label="TVA" suffix="%" />
      <NumberField {...p} name="eurRateFCFA" label="1 EUR" suffix="FCFA" step="0.000001" />
      <NumberField {...p} name="usdRateFCFA" label="1 USD" suffix="FCFA" step="0.000001" />
    </div>
  ),
  pastMessage: SCALE_MESSAGES.fiscal.past,
};

/** « pro_business » → « Pro Business » (les tarifs ne portent que l'identifiant de la formule). */
const planLabel = (id: string) => id.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const tariffScale: ScaleDefinition<TarifFormuleDTO> = {
  id: "tarifs",
  resource: "abonnements.tarifs",
  label: "Prix des formules",
  description:
    "Prix mensuel, prix annuel et jours d'essai de chaque formule d'abonnement. Un abonnement déjà demandé garde son prix.",
  scopes: {
    label: "Formule",
    options: (ids) => ids.sort().map((id) => ({ id, label: planLabel(id) })),
    of: (v) => v.planId,
  },
  values: [
    { header: "Prix mensuel", render: (v) => fcfa(v.priceMonthlyFCFA) },
    { header: "Prix annuel", render: (v) => fcfa(v.priceYearlyFCFA) },
    { header: "Essai gratuit", render: (v) => (v.trialDays ? `${v.trialDays} jours` : "Aucun") },
  ],
  list: () => baremesApi.tarifs.list(),
  publish: baremesApi.tarifs.publish,
  schema: tarifFormuleSchema,
  initial: (c) => ({
    priceMonthlyFCFA: c?.priceMonthlyFCFA ?? "",
    priceYearlyFCFA: c?.priceYearlyFCFA ?? "",
    trialDays: c?.trialDays ?? "",
  }),
  toInput: (v, m) => ({
    planId: m.scope,
    priceMonthlyFCFA: num(v.priceMonthlyFCFA),
    priceYearlyFCFA: num(v.priceYearlyFCFA),
    trialDays: num(v.trialDays),
    validFrom: m.validFrom,
  }),
  Fields: (p) => (
    <div className="grid gap-4 sm:grid-cols-3">
      <NumberField {...p} name="priceMonthlyFCFA" label="Prix mensuel" suffix="FCFA" />
      <NumberField {...p} name="priceYearlyFCFA" label="Prix annuel" suffix="FCFA" />
      <NumberField {...p} name="trialDays" label="Jours d'essai" hint="De 0 à 365." />
    </div>
  ),
  pastMessage: SCALE_MESSAGES.tarif.past,
};
