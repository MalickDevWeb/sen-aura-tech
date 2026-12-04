/**
 * Faux serveur — PAIEMENTS : agrégat Reversement, SEUL MAÎTRE des retraits (formateurs, prestataires, ambassadeurs,
 * partenaires).
 *
 * - Chaque contexte d'origine tient son journal (ses demandes) et publie ReversementDemande : ici, la livraison de
 *   l'événement est simulée par `syncReversements` (une demande d'origine inconnue devient un Reversement EN_ATTENTE
 *   numéroté RET-AAAA-NNNN ; une demande déjà connue n'est jamais recréée).
 * - Une demande dont l'événement est « en transit » (`reversementsEnTransit`) n'est pas encore dans la file : les routes
 *   historiques répondent alors 409 DemandeNonTransmise.
 * - `decideReversement` = cas d'usage TraiterReversement, appelé par la route de paiements ET par les façades
 *   historiques (academy, ambassadeurs) : une seule décision possible par demande. La décision est ensuite reportée
 *   sur la demande d'origine (ReversementEffectue / ReversementRejete → RETRAIT_VERSE / RETRAIT_REJETE).
 */
import type { PayoutDTO } from "../../../../contract/domains/payments.schemas";
import { audit, type MockDbData } from "../../db";
import { fail, type MockResponse } from "../../router";
import { nowIso } from "./http";
import { channel, originRequests, type OriginRequest } from "./reversement-origins";
import { paymentsDb, type PaymentsDb, type StoredReversement } from "./state";

type Origin = PayoutDTO["origin"];

export const REF_USED = "Cette référence de transaction est déjà enregistrée pour un autre versement.";
export const keyOf = (origin: Origin, requestId: string) => `${origin}:${requestId}`;

/** Prochain numéro RET-AAAA-NNNN (séquence annuelle). */
function nextNumber(d: PaymentsDb, at: string): string {
  const prefix = `RET-${new Date(at).getFullYear()}-`;
  const max = d.reversements
    .filter((r) => r.number.startsWith(prefix))
    .reduce((m, r) => Math.max(m, Number(r.number.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

function toReversement(d: PaymentsDb, req: OriginRequest): StoredReversement {
  const { row } = req;
  const method = channel(req.method);
  const notes = row.notes ?? row.note;
  return {
    id: `rev-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`,
    number: nextNumber(d, row.requestedAt),
    origin: req.origin,
    requestId: row.id,
    ...req.beneficiary,
    amountFCFA: row.amountFCFA,
    method,
    ...(method === "VIREMENT" ? { bankAccount: req.coordinates } : { phone: req.coordinates }),
    // Demandes antérieures déjà traitées dans leur contexte : reprises telles quelles.
    status: row.status,
    ...(row.transactionRef ? { transactionRef: row.transactionRef } : {}),
    ...(notes ? { notes } : {}),
    requestedAt: row.requestedAt,
    ...(row.processedAt ? { processedAt: row.processedAt } : {}),
  };
}

/** Livraison simulée de ReversementDemande : chaque demande d'origine reçue devient un Reversement (une seule fois). */
export function syncReversements(data: MockDbData): PaymentsDb {
  const d = paymentsDb(data);
  const known = new Set(d.reversements.map((r) => keyOf(r.origin, r.requestId)));
  const fresh = originRequests(data)
    .filter(
      (q) => !known.has(keyOf(q.origin, q.row.id)) && !d.reversementsEnTransit.includes(keyOf(q.origin, q.row.id)),
    )
    .sort((a, b) => a.row.requestedAt.localeCompare(b.row.requestedAt));
  for (const q of fresh) d.reversements.push(toReversement(d, q));
  return d;
}

/** Reversement d'une demande d'origine (identifiant de la demande ou numéro RET-…). */
export function findByRequest(d: PaymentsDb, origin: Origin, idOrNumber: string): StoredReversement | undefined {
  const k = idOrNumber.trim().toUpperCase();
  return d.reversements.find(
    (r) => r.origin === origin && (r.requestId.toUpperCase() === k || r.number.toUpperCase() === k),
  );
}

/** La demande existe-t-elle dans son contexte d'origine ? (sinon 404 côté route historique) */
export const originRequestExists = (data: MockDbData, origin: Origin, idOrNumber: string) =>
  originRequests(data).some((q) => q.origin === origin && q.row.id.toUpperCase() === idOrNumber.trim().toUpperCase());

export interface DecisionInput {
  decision: "PAYE" | "REJETE";
  transactionRef?: string;
  notes?: string;
}

/**
 * TraiterReversement : EN_ATTENTE → PAYE (référence unique) ou REJETE (motif), une seule fois, puis report sur la
 * demande d'origine. `alreadyDone` : message de la route appelante (« déjà traitée »).
 */
export function decideReversement(
  data: MockDbData,
  rev: StoredReversement,
  input: DecisionInput,
  userId: string,
  alreadyDone = "Cette demande de retrait a déjà été traitée.",
): MockResponse | null {
  const d = paymentsDb(data);
  if (rev.status !== "EN_ATTENTE") return fail(409, alreadyDone);
  const ref = input.decision === "PAYE" ? input.transactionRef?.trim() : undefined;
  if (input.decision === "PAYE" && !ref)
    return fail(400, "Saisissez la référence de la transaction effectuée.", {
      fieldErrors: { transactionRef: "Saisissez la référence de la transaction effectuée." },
    });
  if (ref && d.reversements.some((r) => r !== rev && (r.transactionRef || "").toUpperCase() === ref.toUpperCase()))
    return fail(409, REF_USED, { fieldErrors: { transactionRef: "Référence déjà utilisée." } });
  Object.assign(rev, {
    status: input.decision,
    processedAt: nowIso(),
    processedBy: userId,
    ...(ref ? { transactionRef: ref } : {}),
    ...(input.notes ? { notes: input.notes } : {}),
  });
  audit(userId, input.decision === "PAYE" ? "PAYOUT_PAID" : "PAYOUT_REJECTED", rev.number, ref || input.notes);
  notifyOrigin(data, rev);
  return null;
}

/** ReversementEffectue / ReversementRejete → la demande d'origine reçoit le résultat (rejet : montant de nouveau disponible). */
function notifyOrigin(data: MockDbData, rev: StoredReversement): void {
  const req = originRequests(data).find((q) => q.origin === rev.origin && q.row.id === rev.requestId);
  if (!req) return;
  req.row.status = rev.status;
  req.row.processedAt = rev.processedAt;
  if (rev.origin === "AMBASSADEURS") {
    if (rev.transactionRef) req.row.transactionRef = rev.transactionRef;
    if (rev.notes) req.row.notes = rev.notes;
  }
  if (rev.origin === "ACADEMY" && rev.notes) req.row.note = rev.notes;
}

/** Réponse publique d'un reversement (sans donnée interne). */
export function toPayoutDto(r: StoredReversement): PayoutDTO {
  const { processedBy: _by, ...dto } = r;
  void _by;
  return dto;
}
