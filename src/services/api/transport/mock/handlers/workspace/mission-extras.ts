/**
 * Mission vue par l'admin : prix client, règlement (projection du paiement attendu, objet SERVICE), annulation ou
 * interruption.
 * Champs du contrat v1 (MissionDto) réservés à l'admin ; jamais montrés au prestataire.
 */
import type { MissionDTO, MissionPaymentStatus } from "../../../../contract/domains/prestations-v1";
import type { PaymentDTO } from "../../../../contract/domains/payments.schemas";
import type { MockDbData, MockMission } from "../../db";

type AdminFields = Pick<
  MissionDTO,
  "clientPriceFCFA" | "paymentStatus" | "cancelledAt" | "cancelReason" | "interrupted"
>;

function paymentStatusOf(d: MockDbData, m: MockMission, price: number): MissionPaymentStatus {
  if (price < 1) return "SANS_OBJET";
  const payments = (d as MockDbData & { payments?: PaymentDTO[] }).payments ?? [];
  const paid = payments.some((p) => p.purpose === "SERVICE" && p.objectReference === m.id && p.status === "CONFIRME");
  // Mission annulée ou interrompue : plus rien à encaisser (règlement inchangé, SANS_OBJET).
  if (paid) return "PAYE";
  return m.status === "ANNULEE" ? "SANS_OBJET" : "A_ENCAISSER";
}

/** Champs admin d'une mission (motif et date d'annulation : aussi pour le prestataire assigné). */
export function missionAdminFields(d: MockDbData, m: MockMission, admin: boolean): AdminFields {
  const cancel =
    m.status === "ANNULEE"
      ? { cancelledAt: m.cancelledAt, cancelReason: m.cancelReason, interrupted: m.interrupted || undefined }
      : {};
  if (!admin) return cancel;
  const price = m.devisId ? 0 : (m.clientPriceFCFA ?? 0);
  return { ...cancel, clientPriceFCFA: price, paymentStatus: paymentStatusOf(d, m, price) };
}
