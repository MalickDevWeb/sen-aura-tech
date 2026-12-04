/**
 * Mappeurs des barèmes datés (contrat : contract/domains/baremes.schemas.ts).
 * Taux et montants « NUMERIC » écrits en texte acceptés ; `validTo` null → absent (version en vigueur).
 */
import {
  type BaremeAcademyDTO,
  type BaremeCommissionDTO,
  type BaremeFiscalDTO,
  type BaremePartenaireDTO,
  type BaremeReversementDTO,
  type ScaleTierDTO,
  type ScaleVersionDTO,
  type TarifFormuleDTO,
} from "../contract/domains/baremes.schemas";
import { PAYOUT_ORIGINS } from "../contract/domains/payments.schemas";
import { f, mapper, type Spec } from "./core";

const version: Spec<ScaleVersionDTO> = {
  id: f.str(),
  validFrom: f.date(),
  validTo: f.optDate(),
  publishedBy: f.str(),
  publishedByName: f.optStr(),
};

export const toScaleTier = mapper<ScaleTierDTO>({ minFCFA: f.num(), ratePercent: f.num() });

export const toBaremeReversement = mapper<BaremeReversementDTO>({
  ...version,
  origin: f.oneOf(PAYOUT_ORIGINS, "PRESTATIONS"),
  minimumFCFA: f.num(),
  maximumFCFA: f.num(),
  singlePending: f.bool(),
});

export const toBaremeAcademy = mapper<BaremeAcademyDTO>({ ...version, trainerPercent: f.num() });

export const toBaremeCommission = mapper<BaremeCommissionDTO>({
  ...version,
  tiers: f.list(toScaleTier),
  defaultAmbassadorRate: f.num(),
});

export const toBaremePartenaire = mapper<BaremePartenaireDTO>({ ...version, tiers: f.list(toScaleTier) });

export const toBaremeFiscal = mapper<BaremeFiscalDTO>({
  ...version,
  vatRate: f.num(),
  eurRateFCFA: f.num(),
  usdRateFCFA: f.num(),
  current: f.bool(),
  createdAt: f.date(),
});

export const toTarifFormule = mapper<TarifFormuleDTO>({
  ...version,
  planId: f.str(),
  priceMonthlyFCFA: f.num(),
  priceYearlyFCFA: f.num(),
  trialDays: f.num(),
  createdAt: f.date(),
});
