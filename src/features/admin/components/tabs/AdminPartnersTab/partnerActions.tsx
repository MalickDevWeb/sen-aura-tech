import React from "react";
import { CheckCircle2, Eye, FolderKanban, PauseCircle, Trash2, XCircle } from "lucide-react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import type { DataTableAction } from "@/shared/ui/DataTable/types";
import { allowIf } from "../../../hooks/teamGate";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { canMove, partnerNotifyRowAction } from "./partnerDecisions";
import type { usePartnerProjectTools } from "./usePartnerProjectTools";
import type { usePartnerStatus } from "./usePartnerStatus";

interface PartnerActionPermissions {
  projects: boolean;
  viewAs: boolean;
  decide: boolean;
  remove: boolean;
}

interface PartnerActionsOptions {
  can: PartnerActionPermissions;
  projects: Pick<ReturnType<typeof usePartnerProjectTools>, "openProjects">;
  confirm: ReturnType<typeof useAdminConfirm>["confirm"];
  setStatus: ReturnType<typeof usePartnerStatus>;
  trashPartner: DataTableAction<PartnerDTO>;
  viewSpace: (partner: PartnerDTO) => void;
}

export function partnerActions({
  can,
  projects,
  confirm,
  setStatus,
  trashPartner,
  viewSpace,
}: PartnerActionsOptions): DataTableAction<PartnerDTO>[] {
  return [
    partnerNotifyRowAction,
    allowIf(can.projects, {
      label: "Projets & commissions",
      icon: <FolderKanban className="h-4 w-4" />,
      hidden: (partner) => partner.status !== "VALIDE" && partner.status !== "SUSPENDU",
      onClick: projects.openProjects,
    }),
    allowIf(can.viewAs, {
      label: "Voir son espace",
      icon: <Eye className="h-4 w-4" />,
      hidden: (partner) => !partner.userId || partner.status !== "VALIDE",
      onClick: viewSpace,
    }),
    allowIf(can.decide, {
      label: (partner) => (partner.status === "SUSPENDU" ? "Réactiver" : "Valider"),
      icon: <CheckCircle2 className="h-4 w-4" />,
      hidden: (partner) => !canMove(partner, "VALIDE"),
      onClick: (partner) =>
        setStatus(
          partner,
          "VALIDE",
          partner.status === "SUSPENDU"
            ? `Badge de ${partner.companyName} réactivé.`
            : `${partner.companyName} est désormais partenaire validé.`,
        ),
    }),
    allowIf(can.decide, {
      label: "Suspendre le badge",
      icon: <PauseCircle className="h-4 w-4" />,
      tone: "danger",
      hidden: (partner) => !canMove(partner, "SUSPENDU"),
      onClick: (partner) =>
        confirm({
          title: "Suspendre ce partenaire ?",
          message: `Le badge de ${partner.companyName} sera affiché « suspendu, non valable » à toute personne qui le scanne.`,
          confirmLabel: "Suspendre",
          danger: true,
          onConfirm: () => setStatus(partner, "SUSPENDU", `Badge de ${partner.companyName} suspendu.`),
        }),
    }),
    allowIf(can.remove, trashPartner),
    allowIf(can.decide, {
      label: "Remettre en attente",
      icon: <PauseCircle className="h-4 w-4" />,
      hidden: (partner) => !canMove(partner, "EN_ATTENTE"),
      onClick: (partner) => setStatus(partner, "EN_ATTENTE", `${partner.companyName} remis en attente.`),
    }),
    allowIf(can.decide, {
      label: "Refuser",
      icon: <XCircle className="h-4 w-4" />,
      tone: "danger",
      hidden: (partner) => !canMove(partner, "REFUSE"),
      onClick: (partner) =>
        confirm({
          title: "Refuser ce partenaire ?",
          message: `La demande de ${partner.companyName} sera marquée comme refusée.`,
          confirmLabel: "Refuser",
          danger: true,
          onConfirm: () => setStatus(partner, "REFUSE", `Demande de ${partner.companyName} refusée.`),
        }),
    }),
  ];
}
