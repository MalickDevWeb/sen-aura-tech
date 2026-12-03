import { Wrench } from "lucide-react";
import { PriceDisplay, CellText, type DataTableColumn } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import type { Mission } from "../../../hooks/useProDashboard";
import { MissionStatusBadge } from "../../MissionStatusBadge";

/** Colonnes du tableau des interventions en cours. */
export const missionColumns: DataTableColumn<Mission>[] = [
  {
    key: "mission",
    header: "Intervention",
    primary: true,
    render: (m) => (
      <CellText
        icon={<Wrench className="h-4 w-4" />}
        title={m.title}
        sub={[m.id, m.pole].filter(Boolean).join(" · ")}
      />
    ),
  },
  { key: "client", header: "Client", render: (m) => m.clientName || "—" },
  { key: "place", header: "Lieu", render: (m) => m.location || "—" },
  { key: "date", header: "Date prévue", render: (m) => formatDate(m.scheduledDate) || "À planifier" },
  { key: "reward", header: "Montant", render: (m) => <PriceDisplay amountFcfa={m.rewardFCFA} /> },
  { key: "status", header: "Statut", aside: true, render: (m) => <MissionStatusBadge status={m.status} /> },
];
