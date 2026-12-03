import React from "react";
import { Wrench, Search } from "lucide-react";
import { Button, EmptyState, PriceDisplay, CellText, DataTable, type DataTableColumn } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface ClientBookingsTabProps {
  myBookings: any[];
  loading?: boolean;
  onNavigate?: (tab: string) => void;
}

export const ClientBookingsTab: React.FC<ClientBookingsTabProps> = ({ myBookings, loading, onNavigate }) => {
  const columns: DataTableColumn<any>[] = [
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
    { key: "status", header: "Statut", aside: true, render: (b) => <BusinessStatus status={b.status} /> },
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

      <DataTable
        label="Mes réservations de techniciens"
        rows={myBookings}
        rowKey={(b) => b.id}
        loading={loading}
        columns={columns}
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
    </div>
  );
};
