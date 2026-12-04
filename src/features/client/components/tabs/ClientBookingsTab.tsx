import React, { useState } from "react";
import { Ban, Wrench, Search } from "lucide-react";
import { BOOKING_STATUS_LABELS } from "@/domains/prestations";
import type { ClientBookingDTO } from "@/services/api/contract/domains/prestations-v1";
import { bookingCancelSchema } from "@/services/api/contract/domains/cancel-reason";
import { clientApi } from "@/services/api/endpoints/client";
import {
  Button,
  EmptyState,
  Notice,
  PriceDisplay,
  CellText,
  DataTable,
  ReasonDialog,
  type DataTableColumn,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { reloadClientData } from "../../hooks/useClientData";

const CANCELLED_BY: Record<NonNullable<ClientBookingDTO["cancelledBy"]>, string> = {
  CLIENT: "Annulée par vous",
  PRESTATAIRE: "Annulée par le prestataire",
  ADMIN: "Annulée par SEN AURA TECH",
};

interface ClientBookingsTabProps {
  myBookings: ClientBookingDTO[];
  loading?: boolean;
  onNavigate?: (tab: string) => void;
}

export const ClientBookingsTab: React.FC<ClientBookingsTabProps> = ({ myBookings, loading, onNavigate }) => {
  const [cancelling, setCancelling] = useState<ClientBookingDTO | null>(null);
  const [done, setDone] = useState<string | null>(null);

  /** POST /api/v1/prestations/client/reservations/:id/annulation — le créneau redevient libre. */
  const cancel = async (reason: string): Promise<string | void> => {
    if (!cancelling) return;
    const res = await clientApi.cancelBooking(cancelling.id, { reason });
    if (!res.ok) {
      if (res.status === 409) void reloadClientData();
      return res.error || "La réservation n'a pas pu être annulée.";
    }
    setDone(`Réservation chez ${cancelling.proName || "le technicien"} annulée : le prestataire est prévenu.`);
    void reloadClientData();
  };

  const columns: DataTableColumn<ClientBookingDTO>[] = [
    {
      key: "pro",
      header: "Technicien",
      primary: true,
      render: (b) => (
        <CellText
          icon={<Wrench className="h-4 w-4" />}
          title={b.proName || "Technicien"}
          sub={b.proCategory || b.description}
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
      render: (b) =>
        b.estimatedFCFA ? (
          <PriceDisplay amountFcfa={b.estimatedFCFA} />
        ) : (
          <span className="text-ink-500">Sur devis</span>
        ),
    },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (b) => (
        <span className="flex flex-col items-start gap-1">
          <BusinessStatus status={b.status} labels={BOOKING_STATUS_LABELS} />
          {b.status === "ANNULEE" && (b.cancelledBy || b.cancelReason) && (
            <span className="max-w-[16rem] text-[12px] text-ink-600">
              {[b.cancelledBy && CANCELLED_BY[b.cancelledBy], b.cancelReason].filter(Boolean).join(" · ")}
            </span>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <TabHeader
        title="Techniciens réservés"
        count={myBookings.length}
        subtitle="Vos demandes d'intervention à domicile ou sur site, et leur avancement."
        actions={
          onNavigate && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Search className="h-4 w-4" />}
              onClick={() => onNavigate("marketplace")}
            >
              Réserver un pro
            </Button>
          )
        }
      />

      {done && (
        <Notice tone="success" onClose={() => setDone(null)}>
          {done}
        </Notice>
      )}

      <DataTable
        label="Mes réservations de techniciens"
        rows={myBookings}
        rowKey={(b) => b.id}
        loading={loading}
        columns={columns}
        actions={(b) =>
          b.canCancel ? (
            <Button size="sm" variant="ghost" icon={<Ban className="h-4 w-4" />} onClick={() => setCancelling(b)}>
              Annuler ma réservation
            </Button>
          ) : null
        }
        empty={
          <EmptyState
            icon={<Wrench className="h-5 w-5" />}
            title="Aucune réservation pour le moment"
            text="Trouvez un technicien vérifié près de chez vous sur la Marketplace des pros."
            action={
              onNavigate && (
                <Button size="sm" onClick={() => onNavigate("marketplace")}>
                  Trouver un technicien
                </Button>
              )
            }
          />
        }
      />

      <ReasonDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title="Annuler ma réservation ?"
        message={
          cancelling
            ? `Intervention de ${cancelling.proName || "votre technicien"} le ${[formatDate(cancelling.date), cancelling.time].filter(Boolean).join(" à ")} : le créneau sera libéré et le prestataire prévenu.`
            : undefined
        }
        schema={bookingCancelSchema}
        label="Motif (facultatif)"
        hint="500 caractères maximum."
        required={false}
        confirmLabel="Annuler la réservation"
        onConfirm={cancel}
      />
    </div>
  );
};
