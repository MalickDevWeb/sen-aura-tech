/**
 * Barèmes datés « taux » : part formateur Academy, commissions des ambassadeurs et des partenaires (tranches).
 * Schémas et messages : contract/domains/baremes.schemas.ts (mêmes règles que le faux serveur et le backend).
 */
import React from "react";
import {
  baremeAcademySchema,
  baremeCommissionSchema,
  baremePartenaireSchema,
  SCALE_MESSAGES,
  type BaremeAcademyDTO,
  type BaremeCommissionDTO,
  type BaremePartenaireDTO,
} from "@/services/api/contract/domains/baremes.schemas";
import { baremesApi } from "@/services/api/endpoints/baremes";
import type { ScaleDefinition } from "../types";
import { num, NumberField, pct, tierInput, tierRows, tiersText, TiersEditor } from "./fields";

export const academyScale: ScaleDefinition<BaremeAcademyDTO> = {
  id: "academy",
  resource: "academy.baremes",
  label: "Part formateur",
  description: "Part des inscriptions payées reversée au formateur. Chaque inscription garde la part de sa version.",
  values: [
    { header: "Part formateur", render: (v) => pct(v.trainerPercent) },
    { header: "Part plateforme", render: (v) => pct(100 - v.trainerPercent) },
  ],
  list: () => baremesApi.academy.list(),
  publish: baremesApi.academy.publish,
  schema: baremeAcademySchema,
  initial: (c) => ({ trainerPercent: c?.trainerPercent ?? "" }),
  toInput: (v, m) => ({ trainerPercent: num(v.trainerPercent), validFrom: m.validFrom }),
  Fields: (p) => <NumberField {...p} name="trainerPercent" label="Part formateur" suffix="%" hint="De 0 à 100 %." />,
  pastMessage: SCALE_MESSAGES.standard.past,
};

export const commissionScale: ScaleDefinition<BaremeCommissionDTO> = {
  id: "ambassadeurs",
  resource: "ambassadeurs.baremes",
  label: "Commissions ambassadeurs",
  description:
    "Taux selon le montant signé et taux personnel par défaut d'un nouvel ambassadeur. Chaque commission garde le taux de sa version.",
  values: [
    { header: "Tranches", render: (v) => tiersText(v.tiers) },
    { header: "Taux par défaut", render: (v) => pct(v.defaultAmbassadorRate) },
  ],
  list: () => baremesApi.commission.list(),
  publish: baremesApi.commission.publish,
  schema: baremeCommissionSchema,
  initial: (c) => ({
    tiers: tierRows(c?.tiers ?? [{ minFCFA: 0, ratePercent: 10 }]),
    defaultAmbassadorRate: c?.defaultAmbassadorRate ?? "",
  }),
  toInput: (v, m) => ({
    tiers: tierInput(v.tiers),
    defaultAmbassadorRate: num(v.defaultAmbassadorRate),
    validFrom: m.validFrom,
  }),
  Fields: (p) => (
    <div className="space-y-4">
      <TiersEditor {...p} />
      <NumberField {...p} name="defaultAmbassadorRate" label="Taux personnel par défaut" suffix="%" />
    </div>
  ),
  pastMessage: SCALE_MESSAGES.standard.past,
};

export const partnerScale: ScaleDefinition<BaremePartenaireDTO> = {
  id: "partenaires",
  resource: "partenaires.baremes",
  label: "Commissions partenaires",
  description: "Taux de commission selon le montant du projet apporté. Chaque projet garde le taux de sa version.",
  values: [{ header: "Tranches", render: (v) => tiersText(v.tiers) }],
  list: () => baremesApi.partenaire.list(),
  publish: baremesApi.partenaire.publish,
  schema: baremePartenaireSchema,
  initial: (c) => ({ tiers: tierRows(c?.tiers ?? [{ minFCFA: 0, ratePercent: 10 }]) }),
  toInput: (v, m) => ({ tiers: tierInput(v.tiers), validFrom: m.validFrom }),
  Fields: TiersEditor,
  pastMessage: SCALE_MESSAGES.standard.past,
};
