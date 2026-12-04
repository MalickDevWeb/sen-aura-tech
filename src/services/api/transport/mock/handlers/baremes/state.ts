/**
 * Faux serveur — barèmes datés : collections ajoutées à la base simulée de façon paresseuse (sans modifier
 * db.ts) et peuplées avec les taux actuels du site. Les autres handlers lisent ici la version en vigueur
 * (part formateur, commissions, TVA, retraits, prix des formules) au lieu de taux écrits en dur.
 */
import type {
  BaremeAcademyDTO,
  BaremeCommissionDTO,
  BaremeFiscalDTO,
  BaremePartenaireDTO,
  BaremeReversementDTO,
  PayoutOrigin,
  ScaleTierDTO,
  TarifFormuleDTO,
} from "../../../../contract/domains/baremes.schemas";
import { PAYOUT_ORIGINS } from "../../../../contract/domains/payments.schemas";
import type { SubscriptionPlanDTO } from "../../../../contract/domains/abonnements";
import type { MockDbData } from "../../db";
import { SUBSCRIPTION_PLANS } from "../../seed/plans";
import { versionAt } from "./versions";

export interface BaremesState {
  baremesReversement: BaremeReversementDTO[];
  baremesAcademy: BaremeAcademyDTO[];
  baremesCommission: BaremeCommissionDTO[];
  baremesPartenaire: BaremePartenaireDTO[];
  /** Stockées sans `current` (calculé à la lecture). */
  baremesFiscaux: Omit<BaremeFiscalDTO, "current">[];
  tarifsFormules: TarifFormuleDTO[];
}

export type BaremesDb = MockDbData & BaremesState;

const ADMIN = "usr-test-admin";
const OPENING = "2026-01-01T00:00:00.000Z";
const v = (id: string, validFrom: string, validTo?: string) => ({
  id,
  validFrom,
  ...(validTo ? { validTo } : {}),
  publishedBy: ADMIN,
});

/** Barème ambassadeurs du programme : 10 % → 12 % (500 000) → 15 % (1,5 M) → 20 % (3 M). */
const AMBASSADOR_TIERS: ScaleTierDTO[] = [
  { minFCFA: 0, ratePercent: 10 },
  { minFCFA: 500_000, ratePercent: 12 },
  { minFCFA: 1_500_000, ratePercent: 15 },
  { minFCFA: 3_000_000, ratePercent: 20 },
];
/** Barème partenaires : 10 % jusqu'à 100 000, 12 % jusqu'à 500 000, 15 % jusqu'à 1 M, 20 % au-delà. */
const PARTNER_TIERS: ScaleTierDTO[] = [
  { minFCFA: 0, ratePercent: 10 },
  { minFCFA: 100_001, ratePercent: 12 },
  { minFCFA: 500_001, ratePercent: 15 },
  { minFCFA: 1_000_001, ratePercent: 20 },
];

function seed(): BaremesState {
  return {
    baremesReversement: PAYOUT_ORIGINS.map((origin) => ({
      ...v(`bar-ret-${origin.toLowerCase()}`, OPENING),
      origin,
      minimumFCFA: 5000,
      maximumFCFA: 5_000_000,
      singlePending: origin === "PARTENAIRES",
    })),
    baremesAcademy: [
      { ...v("bar-aca-2025", "2025-01-01T00:00:00.000Z", OPENING), trainerPercent: 65 },
      { ...v("bar-aca-2026", OPENING), trainerPercent: 70 },
    ],
    baremesCommission: [{ ...v("bar-amb-2026", OPENING), tiers: AMBASSADOR_TIERS, defaultAmbassadorRate: 12 }],
    baremesPartenaire: [{ ...v("bar-par-2026", OPENING), tiers: PARTNER_TIERS }],
    baremesFiscaux: [
      {
        ...v("bar-fis-2025", "2025-01-01T00:00:00.000Z", "2026-07-01T00:00:00.000Z"),
        vatRate: 18,
        eurRateFCFA: 655.957,
        usdRateFCFA: 610,
        createdAt: "2024-12-20T10:00:00.000Z",
      },
      {
        ...v("bar-fis-2026", "2026-07-01T00:00:00.000Z"),
        vatRate: 18,
        eurRateFCFA: 655.957,
        usdRateFCFA: 600,
        createdAt: "2026-06-25T10:00:00.000Z",
      },
    ],
    tarifsFormules: SUBSCRIPTION_PLANS.map((p) => ({
      ...v(`bar-tar-${p.id}`, OPENING),
      planId: p.id,
      priceMonthlyFCFA: p.priceMonthlyFCFA,
      priceYearlyFCFA: p.priceYearlyFCFA,
      trialDays: p.trialDays,
      createdAt: "2025-12-15T10:00:00.000Z",
    })),
  };
}

/** Ajoute (une seule fois) les collections des barèmes. */
export function baremesDb(d: MockDbData): BaremesDb {
  const x = d as MockDbData & Partial<BaremesState>;
  if (!x.baremesReversement) Object.assign(x, seed());
  return x as BaremesDb;
}

/* ---------------- Valeurs en vigueur, lues par les autres handlers ---------------- */

const tierRate = (tiers: ScaleTierDTO[], amount: number) =>
  tiers.reduce((rate, t) => (amount >= t.minFCFA ? t.ratePercent : rate), tiers[0]?.ratePercent ?? 0);

/** Barème de retrait en vigueur d'une origine. */
export function payoutRule(d: MockDbData, origin: PayoutOrigin): BaremeReversementDTO {
  const db = baremesDb(d);
  return versionAt(db.baremesReversement.filter((b) => b.origin === origin))!;
}

/** Part formateur en vigueur (%). */
export const currentTrainerPercent = (d: MockDbData) => versionAt(baremesDb(d).baremesAcademy)?.trainerPercent ?? 70;

export function currentCommissionScale(d: MockDbData) {
  const b = versionAt(baremesDb(d).baremesCommission);
  return {
    id: b?.id,
    defaultAmbassadorRate: b?.defaultAmbassadorRate ?? 12,
    rateFor: (amount: number) => tierRate(b?.tiers ?? AMBASSADOR_TIERS, amount),
  };
}

/** Commission partenaire du barème en vigueur pour un montant de projet (arrondie au franc). */
export function currentPartnerCommission(d: MockDbData, amount: number) {
  const b = versionAt(baremesDb(d).baremesPartenaire);
  const rate = tierRate(b?.tiers ?? PARTNER_TIERS, amount);
  return { rate, amount: Math.round((amount * rate) / 100), baremeId: b?.id };
}

/** Barème fiscal en vigueur (TVA, taux de change). */
export const currentFiscal = (d: MockDbData) => versionAt(baremesDb(d).baremesFiscaux)!;

/** Formule au tarif en vigueur (prix et jours d'essai du barème daté) ; le prix est figé dans l'abonnement créé. */
export function pricedPlan<P extends SubscriptionPlanDTO | undefined>(d: MockDbData, plan: P): P {
  if (!plan) return plan;
  const t = versionAt(baremesDb(d).tarifsFormules.filter((x) => x.planId === plan.id));
  return t
    ? { ...plan, priceMonthlyFCFA: t.priceMonthlyFCFA, priceYearlyFCFA: t.priceYearlyFCFA, trialDays: t.trialDays }
    : plan;
}
