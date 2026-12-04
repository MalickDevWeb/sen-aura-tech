/**
 * Faux serveur — PAIEMENTS : demandes de retrait des contextes d'origine (journal de chaque module), sous une forme
 * commune, et verrou de portefeuille (deux opérations simultanées sur le même solde → 409 côté module).
 */
import type { PayoutDTO } from "../../../../contract/domains/payments.schemas";
import type { MockDbData } from "../../db";
import { ensureAcademySeed } from "../academy/seed";
import { ensureAmbassadorsSeed } from "../ambassadors/shared";
import { ensureWorkspaceSeed } from "../workspace/shared";
import { domainA } from "../quotes/shared";

type Origin = PayoutDTO["origin"];
type Status = PayoutDTO["status"];

/** Demande d'origine, sous une forme commune (statut et suite de la décision reportés sur l'objet d'origine). */
export interface OriginRow {
  id: string;
  amountFCFA: number;
  requestedAt: string;
  status: Status;
  processedAt?: string;
  transactionRef?: string;
  notes?: string;
  note?: string;
}
export interface OriginRequest {
  origin: Origin;
  row: OriginRow;
  beneficiary: Pick<PayoutDTO, "beneficiaryId" | "beneficiaryRef" | "beneficiaryName">;
  method: string;
  coordinates: string;
}

export const channel = (m: string): PayoutDTO["method"] =>
  m === "ORANGE_MONEY" || m === "FREE_MONEY" ? m : m.startsWith("VIREMENT") ? "VIREMENT" : "WAVE";

export function originRequests(data: MockDbData): OriginRequest[] {
  ensureAcademySeed(data);
  ensureAmbassadorsSeed(data);
  ensureWorkspaceSeed(data);
  const partners = domainA(data);
  const name = (userId: string) => data.users.find((u) => u.id === userId)?.fullName;
  return [
    ...(data.trainerPayouts ?? []).map((p) => ({
      origin: "ACADEMY" as const,
      row: p,
      beneficiary: { beneficiaryId: p.trainerId, beneficiaryName: name(p.trainerId) },
      method: p.method,
      coordinates: p.phone,
    })),
    ...data.proPayouts.map((p) => ({
      origin: "PRESTATIONS" as const,
      row: p,
      beneficiary: { beneficiaryId: p.proUserId, beneficiaryName: name(p.proUserId) },
      method: p.method,
      coordinates: p.phone,
    })),
    ...data.payouts.map((p) => ({
      origin: "AMBASSADEURS" as const,
      row: p as OriginRow,
      beneficiary: { beneficiaryRef: p.ambassadorId, beneficiaryName: p.ambassadorName },
      method: p.payoutMethod,
      coordinates: p.payoutPhone,
    })),
    ...partners.partnerPayouts.map((p) => ({
      origin: "PARTENAIRES" as const,
      row: p,
      beneficiary: {
        beneficiaryRef: p.partnerId,
        beneficiaryName: data.partners.find((x) => x.id === p.partnerId)?.companyName,
      },
      method: p.method,
      coordinates: p.phone,
    })),
  ];
}

/**
 * Verrou du portefeuille d'un bénéficiaire (« ACADEMY:<compte> », « AMBASSADEURS:<matricule> ») : posé pendant une
 * opération sur le solde. Une demande de retrait qui le trouve posé est refusée (409) : le solde vient de changer.
 */
export function walletBusy(data: MockDbData, origin: Origin, beneficiary: string): boolean {
  const locks = (data as MockDbData & { walletLocks?: string[] }).walletLocks ?? [];
  return locks.includes(`${origin}:${beneficiary}`);
}
