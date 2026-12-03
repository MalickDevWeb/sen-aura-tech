/**
 * Réservations reçues via la Marketplace des pros (GET /api/marketplace/bookings, côté « PRO ») :
 * le prestataire accepte ou refuse une demande en attente, puis déclare son avancement
 * (PUT /api/pro/bookings/:id/status, transitions contrôlées par le serveur).
 */
import React, { useCallback, useMemo, useState } from "react";
import { CalendarCheck, Check, X, Play, CheckCircle2, RefreshCw, MessageCircle } from "lucide-react";
import type { MyBookingDTO } from "@/services/api/contract/domains/shop.types";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import {
  Badge,
  Button,
  Chips,
  ConfirmDialog,
  EmptyState,
  PriceDisplay,
  CellText,
  DataTable,
  StatusBadge,
  buttonClass,
  type DataTableColumn,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";

type BookingStatus = "CONFIRMEE" | "EN_COURS" | "TERMINEE" | "ANNULEE";

interface ProBookingsTabProps {
  bookings: MyBookingDTO[];
  loading: boolean;
  actionLoading: string | null;
  onSetStatus: (id: string, status: BookingStatus) => void;
  onRefresh: () => void;
}

/** Libellés au féminin (« réservation ») ; la couleur vient du StatusBadge partagé. */
const STATUS_LABEL: Record<string, { key: string; label: string }> = {
  CONFIRMEE: { key: "ACCEPTED", label: "Confirmée" },
  EN_COURS: { key: "IN_PROGRESS", label: "En cours" },
  TERMINEE: { key: "COMPLETED", label: "Terminée" },
  ANNULEE: { key: "CANCELLED", label: "Annulée" },
};

const FILTERS = [
  { id: "ALL", label: "Toutes" },
  { id: "EN_ATTENTE", label: "En attente" },
  { id: "CONFIRMEE", label: "Confirmées" },
  { id: "EN_COURS", label: "En cours" },
  { id: "DONE", label: "Terminées / annulées" },
];

export const ProBookingsTab: React.FC<ProBookingsTabProps> = ({
  bookings,
  loading,
  actionLoading,
  onSetStatus,
  onRefresh,
}) => {
  const [filter, setFilter] = useState("ALL");
  const [toRefuse, setToRefuse] = useState<MyBookingDTO | null>(null);
  const closeRefuse = useCallback(() => setToRefuse(null), []);
  const pending = bookings.filter((b) => b.status === "EN_ATTENTE").length;

  const rows = useMemo(
    () =>
      bookings.filter((b) =>
        filter === "ALL"
          ? true
          : filter === "DONE"
            ? b.status === "TERMINEE" || b.status === "ANNULEE"
            : b.status === filter,
      ),
    [bookings, filter],
  );

  const columns: DataTableColumn<MyBookingDTO>[] = [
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

  return (
    <div className="space-y-5">
      <TabHeader
        title="Réservations"
        count={loading && bookings.length === 0 ? undefined : bookings.length}
        subtitle={
          pending
            ? `${pending} demande${pending > 1 ? "s" : ""} à confirmer : acceptez ou refusez rapidement, le client attend votre réponse.`
            : "Les clients qui vous réservent depuis la Marketplace des pros apparaissent ici."
        }
        actions={
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />}
            onClick={onRefresh}
            disabled={loading}
          >
            Actualiser
          </Button>
        }
      />

      {bookings.length > 0 && <Chips items={FILTERS} value={filter} onChange={setFilter} />}

      <DataTable
        label="Réservations reçues via la Marketplace"
        rows={rows}
        rowKey={(b) => b.id}
        columns={columns}
        loading={loading}
        actions={(b) => {
          const busy = actionLoading === `booking:${b.id}`;
          const phone = (b.clientPhone || "").replace(/\s+/g, "");
          return (
            <>
              {b.status === "EN_ATTENTE" && (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Check className="h-4 w-4" />}
                    loading={busy}
                    onClick={() => onSetStatus(b.id, "CONFIRMEE")}
                  >
                    Accepter
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<X className="h-4 w-4" />}
                    disabled={busy}
                    onClick={() => setToRefuse(b)}
                  >
                    Refuser
                  </Button>
                </>
              )}
              {b.status === "CONFIRMEE" && (
                <Button
                  size="sm"
                  icon={<Play className="h-4 w-4" />}
                  loading={busy}
                  onClick={() => onSetStatus(b.id, "EN_COURS")}
                >
                  Démarrer
                </Button>
              )}
              {b.status === "EN_COURS" && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  loading={busy}
                  onClick={() => onSetStatus(b.id, "TERMINEE")}
                >
                  Terminer
                </Button>
              )}
              {phone && b.status !== "ANNULEE" && (
                <a
                  href={getWhatsAppLink(
                    phone,
                    `Bonjour ${b.clientName || ""}, je suis le technicien réservé sur SEN AURA TECH (réservation ${b.id}).`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("outline", "icon", "h-9 w-9")}
                  aria-label={`Écrire à ${b.clientName || "le client"} sur WhatsApp`}
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
              )}
            </>
          );
        }}
        empty={
          <EmptyState
            icon={<CalendarCheck className="h-5 w-5" />}
            title={bookings.length ? "Aucune réservation dans ce filtre" : "Aucune réservation pour le moment"}
            text="Gardez votre fiche, vos zones et votre disponibilité à jour pour être réservé sur la Marketplace."
          />
        }
      />

      <ConfirmDialog
        open={!!toRefuse}
        onClose={closeRefuse}
        onConfirm={() => {
          if (toRefuse) onSetStatus(toRefuse.id, "ANNULEE");
          setToRefuse(null);
        }}
        title="Refuser cette réservation ?"
        message={
          toRefuse
            ? `La demande de ${toRefuse.clientName || "ce client"} sera annulée et le client en sera informé.`
            : undefined
        }
        confirmLabel="Refuser"
        danger
      />
    </div>
  );
};
