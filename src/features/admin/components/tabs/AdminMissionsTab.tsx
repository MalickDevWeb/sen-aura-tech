import React from "react";
import { useRights } from "@/shared/shell";
import { Ban, CheckCircle2, Clock, Wallet, Wrench } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import type { BookingDTO } from "@/services/api/contracts";
import { Card, CardHeader, StatCard, DataTable, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";
import { type AdminDashboardProps } from "../../types";
import { PublishedMissionsCard } from "./AdminMissionsTab/PublishedMissionsCard";
import { useMemberBookings } from "./AdminMissionsTab/useMemberBookings";

const isDone = (b: BookingDTO) => b.status === "TERMINEE";
const isCancelled = (b: BookingDTO) => b.status === "ANNULEE";
const isOngoing = (b: BookingDTO) => !isDone(b) && !isCancelled(b);

/** Interventions : missions publiées (prestations.missions) et réservations marketplace (prestations.reservations). */
export const AdminMissionsTab: React.FC<AdminDashboardProps> = ({ currency }) => {
  const can = useRights({
    missions: ["prestations.missions", "lire"],
    bookings: ["prestations.reservations", "lire"],
    admin: "superAdmin",
  });
  const bookings = useMemberBookings(!can.admin && can.bookings);
  const volume = bookings.filter((b) => !isCancelled(b)).reduce((sum, b) => sum + b.estimatedFCFA, 0);

  const columns: DataTableColumn<BookingDTO>[] = [
    {
      key: "client",
      header: "Client",
      primary: true,
      render: (m) => (
        <span className="block">
          <span className="block font-semibold text-navy-900">{m.clientName || "Client"}</span>
          <span className="block text-[12.5px] text-ink-600">{m.id}</span>
        </span>
      ),
    },
    {
      key: "pro",
      header: "Prestataire",
      render: (m) => (
        <span className="block">
          <span className="block">{m.proName || "Non assigné"}</span>
          {m.proCategory && <span className="block text-[12.5px] text-ink-600">{m.proCategory}</span>}
        </span>
      ),
    },
    { key: "place", header: "Lieu", render: (m) => m.address || m.region || "—" },
    {
      key: "date",
      header: "Date",
      className: "whitespace-nowrap",
      render: (m) => [formatDate(m.date), m.time].filter(Boolean).join(" à ") || "—",
    },
    {
      key: "amount",
      header: "Montant estimé",
      className: "whitespace-nowrap",
      render: (m) => (m.estimatedFCFA ? formatCurrency(m.estimatedFCFA, currency) : "—"),
    },
    { key: "status", header: "Statut", render: (m) => <BusinessStatus status={m.status || "EN_ATTENTE"} /> },
  ];

  return (
    <div className="space-y-5">
      {can.bookings && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={<Clock className="h-5 w-5" />} value={bookings.filter(isOngoing).length} label="En cours" />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            value={bookings.filter(isDone).length}
            label="Terminées"
            tone="success"
          />
          <StatCard
            icon={<Ban className="h-5 w-5" />}
            value={bookings.filter(isCancelled).length}
            label="Annulées"
            tone="info"
          />
          <StatCard
            icon={<Wallet className="h-5 w-5" />}
            value={formatCurrency(volume, currency)}
            label="Volume estimé"
            tone="gold"
          />
        </div>
      )}

      {can.missions && <PublishedMissionsCard />}

      {can.bookings && (
        <Card padding="lg">
          <CardHeader title={`Réservations marketplace (${bookings.length})`} />
          <DataTable
            pageSize={10}
            label="Interventions"
            rows={bookings}
            rowKey={(m) => m.id}
            columns={columns}
            searchText={(m) => `${m.id} ${m.clientName} ${m.proName} ${m.proCategory} ${m.address} ${m.region}`}
            searchPlaceholder="Client, prestataire, lieu…"
            filters={[
              { id: "ALL", label: "Toutes" },
              { id: "ONGOING", label: "En cours", match: isOngoing },
              { id: "DONE", label: "Terminées", match: isDone },
              { id: "CANCELLED", label: "Annulées", match: isCancelled },
            ]}
            empty={{
              icon: <Wrench className="h-5 w-5" />,
              title: "Aucune intervention",
              text: "Les réservations effectuées par les clients apparaîtront ici.",
            }}
          />
        </Card>
      )}
    </div>
  );
};
