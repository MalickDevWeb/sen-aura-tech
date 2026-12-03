/**
 * Réservations reçues via la Marketplace des pros (GET /api/marketplace/bookings, côté « PRO ») :
 * le prestataire accepte ou refuse une demande en attente, puis déclare son avancement
 * (PUT /api/pro/bookings/:id/status, transitions contrôlées par le serveur).
 */
import React, { useCallback, useMemo, useState } from "react";
import { CalendarCheck, RefreshCw } from "lucide-react";
import type { MyBookingDTO } from "@/services/api/contract/domains/shop.types";
import { Button, Chips, ConfirmDialog, EmptyState, DataTable } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { FILTERS, bookingColumns, type BookingStatus } from "./bookingColumns";
import { BookingRowActions } from "./BookingRowActions";

interface ProBookingsTabProps {
  bookings: MyBookingDTO[];
  loading: boolean;
  actionLoading: string | null;
  onSetStatus: (id: string, status: BookingStatus) => void;
  onRefresh: () => void;
}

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
        columns={bookingColumns}
        loading={loading}
        actions={(b) => (
          <BookingRowActions
            booking={b}
            actionLoading={actionLoading}
            onSetStatus={onSetStatus}
            onRefuse={setToRefuse}
          />
        )}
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
