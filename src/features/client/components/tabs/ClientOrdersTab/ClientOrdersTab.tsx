import React, { useCallback, useState } from "react";
import { ShoppingBag, Eye, FileDown, RefreshCw } from "lucide-react";
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { Button, EmptyState, DataTable, Notice } from "@/shared/ui";
import { canOpenInvoice, openOrderInvoice } from "../../../utils/orderInvoice";
import { TabHeader } from "@/shared/components/workspace";
import { orderColumns } from "./columns";
import { OrderDetailDialog } from "./OrderDetailDialog";

interface ClientOrdersTabProps {
  myOrders: ClientOrderDTO[];
  onNavigate?: (tab: string) => void;
  /** Actualise les statuts depuis le serveur */
  onRefresh?: () => void;
  refreshing?: boolean;
  syncError?: string;
}

export const ClientOrdersTab: React.FC<ClientOrdersTabProps> = ({
  myOrders,
  onNavigate,
  onRefresh,
  refreshing,
  syncError,
}) => {
  const [selected, setSelected] = useState<ClientOrderDTO | null>(null);
  const closeDetail = useCallback(() => setSelected(null), []);
  const invoiceAvailable = canOpenInvoice();

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes commandes"
        count={myOrders.length}
        subtitle="Vos achats sur la boutique, leur statut de paiement et leurs factures."
        actions={
          <>
            {onRefresh && (
              <Button
                variant="ghost"
                size="sm"
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
                onClick={onRefresh}
                disabled={refreshing}
              >
                Actualiser
              </Button>
            )}
            {onNavigate && (
              <Button variant="outline" size="sm" onClick={() => onNavigate("boutique")}>
                Visiter la boutique
              </Button>
            )}
          </>
        }
      />

      {syncError && <Notice tone="error">{syncError}</Notice>}

      <DataTable
        label="Mes commandes boutique"
        rows={myOrders}
        rowKey={(o) => o.id}
        columns={orderColumns}
        loading={refreshing}
        actions={(o) => (
          <>
            <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setSelected(o)}>
              Détails
            </Button>
            {invoiceAvailable && (
              <Button
                size="sm"
                variant="ghost"
                icon={<FileDown className="h-4 w-4" />}
                onClick={() => openOrderInvoice(o)}
              >
                Facture
              </Button>
            )}
          </>
        )}
        empty={
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Aucune commande pour le moment"
            text="Ordinateurs, réseaux, caméras, solaire : vos achats sur la boutique apparaîtront ici."
            action={
              onNavigate && (
                <Button size="sm" onClick={() => onNavigate("boutique")}>
                  Découvrir la boutique
                </Button>
              )
            }
          />
        }
      />

      <OrderDetailDialog selected={selected} onClose={closeDetail} invoiceAvailable={invoiceAvailable} />
    </div>
  );
};
