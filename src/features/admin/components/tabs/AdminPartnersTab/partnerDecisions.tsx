/** Partenaires (admin) : changements de statut permis et message « Prévenir sur WhatsApp » après une décision. */
import React from "react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { isAnonymizedPartner, partnerLifecycle } from "@/domains/partenaires";
import { partnerRefusedMessage, partnerSuspendedMessage, partnerValidatedMessage } from "@/services/notifications";
import { WhatsAppNotifyButton, whatsAppNotifyAction } from "@/shared/components/WhatsAppNotifyButton";

/** Action de statut proposée seulement si le cycle la permet (fiche non anonymisée). */
export const canMove = (p: PartnerDTO, to: PartnerDTO["status"]) =>
  !isAnonymizedPartner(p) && partnerLifecycle.can(p.status, to);

/** Message adapté au statut de la fiche ; vide si rien à annoncer (en attente, compte supprimé). */
export function partnerDecisionMessage(p: PartnerDTO): string {
  if (isAnonymizedPartner(p)) return "";
  if (p.status === "VALIDE") return partnerValidatedMessage(p.contactName, p.companyName, p.id);
  if (p.status === "REFUSE") return partnerRefusedMessage(p.contactName, p.companyName);
  if (p.status === "SUSPENDU") return partnerSuspendedMessage(p.contactName, p.companyName);
  return "";
}

/** Bouton du bandeau de succès, juste après la décision. */
export const partnerNotifyButton = (p: PartnerDTO) => (
  <WhatsAppNotifyButton phone={p.phone} message={partnerDecisionMessage(p)} />
);

/** Action de ligne : prévenir plus tard un partenaire déjà validé, refusé ou suspendu. */
export const partnerNotifyRowAction = whatsAppNotifyAction<PartnerDTO>((p) => p.phone, partnerDecisionMessage);
