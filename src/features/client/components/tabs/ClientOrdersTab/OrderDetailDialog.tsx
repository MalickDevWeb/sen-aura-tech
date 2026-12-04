import React from "react";
import { MapPin, XCircle } from "lucide-react";
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { Button, Dialog, Notice, PriceDisplay } from "@/shared/ui";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { cancellationText } from "@/domains/commerce";
import { displayParty } from "@/shared/domain";

interface OrderDetailDialogProps {
  selected: ClientOrderDTO | null;
  onClose: () => void;
  /** Bouton « Facture » (facture officielle, désactivé tant qu'aucune facture n'est émise). */
  invoiceAction?: React.ReactNode;
  /** Pourquoi la facture n'est pas encore disponible. */
  invoiceHint?: string;
  /** Présent seulement si le client peut encore annuler (`canCancel`). */
  onCancel?: () => void;
}

/** Détail d'une commande : lignes et vendeurs, total, livraison, annulation et accès à la facture. */
export const OrderDetailDialog: React.FC<OrderDetailDialogProps> = ({
  selected,
  onClose,
  invoiceAction,
  invoiceHint,
  onCancel,
}) => (
  <Dialog
    open={!!selected}
    onClose={onClose}
    size="lg"
    title={selected ? `Commande #${selected.id}` : ""}
    description={selected ? `Passée le ${formatDate(selected.createdAt, { withTime: true })}` : undefined}
    footer={
      selected && (
        <>
          {onCancel && (
            <Button variant="ghost" icon={<XCircle className="h-4 w-4" />} onClick={onCancel}>
              Annuler la commande
            </Button>
          )}
          {invoiceAction}
        </>
      )
    }
  >
    {selected && (
      <div className="space-y-4 text-[14px] text-ink-700">
        <div className="flex flex-wrap items-center gap-2">
          <BusinessStatus status={selected.status || selected.paymentStatus} />
          {selected.paymentMethod && (
            <span className="text-[13px] text-ink-500">Paiement : {paymentLabel(selected.paymentMethod)}</span>
          )}
        </div>
        {selected.status === "ANNULEE" && (
          <Notice tone={selected.cancelReason === "EXPIREE" ? "warning" : "info"}>
            {cancellationText(selected.cancelReason, selected.cancelComment)}
            {selected.cancelledAt && ` — le ${formatDate(selected.cancelledAt, { withTime: true })}`}
            {selected.cancelReason === "EXPIREE" && ". Le paiement n'a pas été reçu dans le délai : rien n'est dû."}
          </Notice>
        )}
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-100">
          {selected.items.map((it, i) => {
            const qty = it.quantity;
            const unit = it.product.priceFCFA;
            const vendor = it.product.vendorName ? displayParty({ name: it.product.vendorName }).name : "";
            return (
              <li key={`${it.product.id || "ligne"}-${i}`} className="flex items-start justify-between gap-3 px-4 py-3">
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug text-navy-900">{it.product.name}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink-500">
                    Qté {qty}
                    {qty > 1 && (
                      <>
                        {" × "}
                        <PriceDisplay amountFcfa={unit} className="!font-medium !text-ink-500" />
                      </>
                    )}
                    {vendor && ` · Vendu par ${vendor}`}
                  </span>
                </span>
                <PriceDisplay amountFcfa={unit * qty} className="shrink-0 whitespace-nowrap" />
              </li>
            );
          })}
          <li className="flex items-center justify-between gap-3 bg-ink-50 px-4 py-3">
            <span className="font-semibold text-navy-900">Total</span>
            <PriceDisplay amountFcfa={selected.totalFCFA} className="whitespace-nowrap text-[17px]" />
          </li>
        </ul>
        {selected.shippingAddress && (
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            <span>
              Livraison : {selected.shippingAddress}
              {selected.region &&
              !String(selected.shippingAddress).toLowerCase().includes(String(selected.region).toLowerCase())
                ? ` — ${selected.region}`
                : ""}
            </span>
          </p>
        )}
        {invoiceHint && <p className="text-[12.5px] text-ink-500">Facture : {invoiceHint}</p>}
      </div>
    )}
  </Dialog>
);
