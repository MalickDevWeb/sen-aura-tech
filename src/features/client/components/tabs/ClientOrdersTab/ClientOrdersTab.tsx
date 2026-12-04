import React, { useCallback, useState } from "react";
import { ShoppingBag, Eye, FileDown, RefreshCw, XCircle } from "lucide-react";
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { orderCancelSchema } from "@/services/api/contract/domains/shop/commerce-v1";
import { ordersApi } from "@/services/api/endpoints/orders";
import { Button, EmptyState, DataTable, Notice, ReasonDialog } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { OfficialInvoiceModal } from "@/features/documents";
import { orderColumns } from "./columns";
import { OrderDetailDialog } from "./OrderDetailDialog";
import { missingInvoiceReason, useOrderInvoices } from "./useOrderInvoices";

interface ClientOrdersTabProps {
  myOrders: ClientOrderDTO[];
  onNavigate?: (tab: string) => void;
  /** Actualise les statuts depuis le serveur */
  onRefresh?: () => void;
  refreshing?: boolean;
  syncError?: string;
}

/**
 * « Mes commandes » : statut (annulation et son motif compris), facture officielle émise par le module documents,
 * et annulation par le client tant que la commande est en attente et non payée (`canCancel`).
 */
export const ClientOrdersTab: React.FC<ClientOrdersTabProps> = ({
  myOrders,
  onNavigate,
  onRefresh,
  refreshing,
  syncError,
}) => {
  const [selected, setSelected] = useState<ClientOrderDTO | null>(null);
  const [toCancel, setToCancel] = useState<ClientOrderDTO | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closeDetail = useCallback(() => setSelected(null), []);
  const invoices = useOrderInvoices(myOrders);

  const invoiceButton = (o: ClientOrderDTO, variant: "ghost" | "secondary" = "ghost") => {
    const numero = invoices.invoiceFor(o.id);
    const reason = numero ? undefined : missingInvoiceReason(o, invoices.loading);
    return (
      <Button
        size="sm"
        variant={variant}
        icon={<FileDown className="h-4 w-4" />}
        disabled={!numero}
        title={reason}
        aria-label={numero ? `Facture ${numero}` : `Facture indisponible : ${reason}`}
        onClick={() => numero && setInvoiceNumber(numero)}
      >
        Facture
      </Button>
    );
  };

  const cancel = async (reason: string) => {
    if (!toCancel) return;
    const res = await ordersApi.cancel(toCancel.id, { reason });
    if (!res.ok) return res.error || "L'annulation n'a pas pu être enregistrée.";
    setNotice(`Commande #${toCancel.id} annulée.`);
    setSelected(null);
    onRefresh?.();
  };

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
      {notice && (
        <Notice tone="success" onClose={() => setNotice(null)}>
          {notice}
        </Notice>
      )}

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
            {invoiceButton(o)}
            {o.canCancel && (
              <Button size="sm" variant="ghost" icon={<XCircle className="h-4 w-4" />} onClick={() => setToCancel(o)}>
                Annuler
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

      <OrderDetailDialog
        selected={selected}
        onClose={closeDetail}
        invoiceAction={selected && invoiceButton(selected, "secondary")}
        invoiceHint={
          selected && !invoices.invoiceFor(selected.id) ? missingInvoiceReason(selected, invoices.loading) : undefined
        }
        onCancel={selected?.canCancel ? () => setToCancel(selected) : undefined}
      />

      <ReasonDialog
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        title={toCancel ? `Annuler la commande #${toCancel.id} ?` : "Annuler la commande"}
        message="Les articles sont remis en vente et le paiement attendu est annulé. Cette action est définitive."
        schema={orderCancelSchema}
        required={false}
        label="Motif (facultatif)"
        placeholder="Ex. commande passée en double, changement d'avis…"
        confirmLabel="Annuler la commande"
        onConfirm={cancel}
      />

      <OfficialInvoiceModal
        isOpen={!!invoiceNumber}
        onClose={() => setInvoiceNumber(null)}
        invoiceNumber={invoiceNumber || undefined}
      />
    </div>
  );
};
