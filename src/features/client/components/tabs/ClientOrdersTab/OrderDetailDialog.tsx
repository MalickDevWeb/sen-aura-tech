import React from "react";
import { FileDown, MapPin } from "lucide-react";
import { Button, Dialog, PriceDisplay } from "@/shared/ui";
import { openOrderInvoice } from "../../../utils/orderInvoice";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface OrderDetailDialogProps {
  selected: any | null;
  onClose: () => void;
  invoiceAvailable: boolean;
}

/** Détail d'une commande : lignes, total, livraison et accès à la facture. */
export const OrderDetailDialog: React.FC<OrderDetailDialogProps> = ({ selected, onClose, invoiceAvailable }) => (
  <Dialog
    open={!!selected}
    onClose={onClose}
    size="lg"
    title={selected ? `Commande #${selected.id}` : ""}
    description={selected ? `Passée le ${formatDate(selected.createdAt, { withTime: true })}` : undefined}
    footer={
      selected &&
      invoiceAvailable && (
        <Button variant="secondary" icon={<FileDown className="h-4 w-4" />} onClick={() => openOrderInvoice(selected)}>
          Voir la facture (PDF)
        </Button>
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
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-100">
          {(selected.items || []).map((it: any, i: number) => {
            const qty = it.quantity || 1;
            const unit = it.product?.priceFCFA ?? it.priceFCFA ?? 0;
            return (
              <li
                key={`${it.product?.id ?? it.name ?? "ligne"}-${i}`}
                className="flex items-start justify-between gap-3 px-4 py-3"
              >
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug text-navy-900">{it.product?.name ?? it.name}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink-500">
                    Qté {qty}
                    {qty > 1 && (
                      <>
                        {" × "}
                        <PriceDisplay amountFcfa={unit} className="!font-medium !text-ink-500" />
                      </>
                    )}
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
      </div>
    )}
  </Dialog>
);
