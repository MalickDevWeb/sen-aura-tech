/** Missions des prestataires (admin) : colonnes du tableau (mission, prestataire, montants, règlement, statut). */
import React from "react";
import { MISSION_PAYMENT_LABELS, MISSION_STATUS_LABELS } from "@/domains/prestations";
import type { MissionDTO } from "@/services/api/contract/domains/prestations-v1";
import { PriceDisplay, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";

/** Annulation possible tant que la mission n'est pas partie (règle du domaine Prestations). */
export const canCancelMission = (m: MissionDTO) => m.status === "DISPONIBLE" || m.status === "ACCEPTEE";
/** Interruption : mission déjà partie (en route, sur site, en travaux) qui ne sera pas terminée. */
export const canInterruptMission = (m: MissionDTO) =>
  m.status === "EN_ROUTE" || m.status === "SUR_SITE" || m.status === "TRAVAUX_EN_COURS";

export const missionColumns: DataTableColumn<MissionDTO>[] = [
  {
    key: "mission",
    header: "Mission",
    primary: true,
    render: (m) => (
      <span className="block">
        <span className="block font-semibold text-navy-900">{m.title}</span>
        <span className="block text-[12.5px] text-ink-600">
          {m.id} · {m.clientName}
        </span>
      </span>
    ),
  },
  { key: "pole", header: "Spécialité", render: (m) => m.pole },
  {
    key: "pro",
    header: "Prestataire",
    render: (m) => m.assignedPro || (m.isDirect ? "Adressée (en attente)" : "Ouverte"),
  },
  { key: "date", header: "Date", className: "whitespace-nowrap", render: (m) => formatDate(m.scheduledDate) || "—" },
  { key: "reward", header: "Rémunération", render: (m) => <PriceDisplay amountFcfa={m.rewardFCFA} /> },
  {
    key: "client",
    header: "Prix client",
    render: (m) =>
      m.clientPriceFCFA ? (
        <span className="block">
          <PriceDisplay amountFcfa={m.clientPriceFCFA} />
          {m.paymentStatus && (
            <span className="block text-[12px] text-ink-600">{MISSION_PAYMENT_LABELS[m.paymentStatus]}</span>
          )}
        </span>
      ) : (
        <span className="text-[12.5px] text-ink-500">{m.paymentStatus ? MISSION_PAYMENT_LABELS.SANS_OBJET : "—"}</span>
      ),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (m) => (
      <span className="flex flex-col items-start gap-1">
        <BusinessStatus status={m.status} labels={MISSION_STATUS_LABELS} />
        {m.status === "ANNULEE" && (m.interrupted || m.cancelReason) && (
          <span className="max-w-[16rem] text-[12px] text-ink-600" title={m.cancelReason}>
            {m.interrupted
              ? `Interrompue en cours de route${m.cancelReason ? ` : ${m.cancelReason}` : ""}`
              : m.cancelReason}
          </span>
        )}
      </span>
    ),
  },
];
