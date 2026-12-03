import { CalendarCheck } from "lucide-react";
import type { MyBookingDTO } from "@/services/api/contract/domains/shop.types";
import { Badge, PriceDisplay, CellText, StatusBadge, type DataTableColumn } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";

export type BookingStatus = "CONFIRMEE" | "EN_COURS" | "TERMINEE" | "ANNULEE";

/** Libellés au féminin (« réservation ») ; la couleur vient du StatusBadge partagé. */
const STATUS_LABEL: Record<string, { key: string; label: string }> = {
  CONFIRMEE: { key: "ACCEPTED", label: "Confirmée" },
  EN_COURS: { key: "IN_PROGRESS", label: "En cours" },
  TERMINEE: { key: "COMPLETED", label: "Terminée" },
  ANNULEE: { key: "CANCELLED", label: "Annulée" },
};

export const FILTERS = [
  { id: "ALL", label: "Toutes" },
  { id: "EN_ATTENTE", label: "En attente" },
  { id: "CONFIRMEE", label: "Confirmées" },
  { id: "EN_COURS", label: "En cours" },
  { id: "DONE", label: "Terminées / annulées" },
];

/** Colonnes du tableau des réservations reçues. */
export const bookingColumns: DataTableColumn<MyBookingDTO>[] = [
  {
    key: "client",
    header: "Client",
    primary: true,
    render: (b) => (
      <CellText
        icon={<CalendarCheck className="h-4 w-4" />}
        title={b.clientName || "Client"}
        sub={[b.id, b.description].filter(Boolean).join(" · ")}
      />
    ),
  },
  {
    key: "date",
    header: "Intervention",
    render: (b) => [formatDate(b.date), b.time].filter(Boolean).join(" à ") || "À planifier",
  },
  { key: "place", header: "Lieu", render: (b) => b.address || b.region || "—" },
  {
    key: "estimate",
    header: "Estimation",
    render: (b) => (b.estimatedFCFA ? <PriceDisplay amountFcfa={b.estimatedFCFA} /> : "Sur devis"),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (b) =>
      b.status === "EN_ATTENTE" ? (
        <Badge tone="warning">À confirmer</Badge>
      ) : (
        <StatusBadge status={STATUS_LABEL[b.status]?.key ?? b.status} label={STATUS_LABEL[b.status]?.label} />
      ),
  },
];
