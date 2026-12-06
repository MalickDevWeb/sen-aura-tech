/** Boutique (admin) : champs des formulaires, moyens de paiement, cycle de commande et colonnes des tableaux. */
import React from "react";
import { Package } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import {
  ORDER_STATUS_LABELS,
  cancellationText,
  checkOrderStatusChange,
  type CancelReason,
  type OrderStatus,
} from "@/domains/commerce";
import { formatDate } from "@/shared/utils/format";
import { stillImage } from "@/shared/utils/media";
import { displayParty } from "@/shared/domain";
import type { AdminField } from "../../AdminFormDialog";

export const PRODUCT_FIELDS: AdminField[] = [
  { name: "name", label: "Nom du produit", required: true },
  { name: "category", label: "Catégorie", required: true, placeholder: "Ex. Solaire & Énergie" },
  { name: "brand", label: "Marque" },
  { name: "priceFCFA", label: "Prix unitaire (FCFA)", type: "number", required: true, min: 0 },
  { name: "stock", label: "Stock", type: "number", required: true, min: 0 },
  {
    name: "mainMediaUrl",
    label: "Image du produit",
    type: "image",
    folder: "sen_aura_vendor_products",
    hint: "Facultatif · JPG, PNG, WebP ou GIF, 10 Mo au plus",
  },
  { name: "description", label: "Description", type: "textarea" },
];

export const STOCK_FIELDS: AdminField[] = [
  { name: "stock", label: "Nouveau stock", type: "number", required: true, min: 0 },
];

export const PAYMENT_LABELS: Record<string, string> = {
  wave: "Wave",
  orange_money: "Orange Money",
  free_money: "Free Money",
  card: "Carte",
};

/** Une action de statut n'est proposée que si le cycle du domaine Commerce la permet (même règle que le serveur). */
export const canMoveTo = (o: { status?: string }, next: OrderStatus) =>
  checkOrderStatusChange((o.status || "EN_ATTENTE") as OrderStatus, next) === null;

/** Vignette d'un produit : la miniature si la couverture est une vidéo (sinon image cassée). */
const cover = (p: { image?: string; mainMediaUrl?: string; mediaType?: string }) =>
  stillImage(p.mainMediaUrl, p.mediaType) || stillImage(p.image);

export const productColumns = (currency: "FCFA" | "EUR"): DataTableColumn<any>[] => [
  {
    key: "product",
    header: "Produit",
    primary: true,
    render: (p) => (
      <span className="flex min-w-0 items-center gap-3">
        {cover(p) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover(p)} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-ink-100 object-cover" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-ink-500">
            <Package className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate font-semibold text-navy-900">{p.name}</span>
          {p.brand && <span className="block truncate text-[12.5px] text-ink-600">{p.brand}</span>}
        </span>
      </span>
    ),
  },
  { key: "category", header: "Catégorie", render: (p) => p.category || "—" },
  {
    key: "price",
    header: "Prix",
    className: "whitespace-nowrap",
    render: (p) => formatCurrency(p.priceFCFA, currency),
  },
  {
    key: "stock",
    header: "Stock",
    render: (p) =>
      p.stock > 0 ? <span className="font-semibold">{p.stock}</span> : <Badge tone="danger">Rupture</Badge>,
  },
];

export const orderColumns = (currency: "FCFA" | "EUR"): DataTableColumn<any>[] => [
  {
    key: "order",
    header: "Commande",
    primary: true,
    render: (o) => (
      <span className="block">
        <span className="block font-semibold text-navy-900">#{o.id}</span>
        <span className="block text-[12.5px] text-ink-600">{displayParty({ name: o.userName }, "Client").name}</span>
      </span>
    ),
  },
  { key: "date", header: "Date", className: "whitespace-nowrap", render: (o) => formatDate(o.createdAt) || "—" },
  { key: "payment", header: "Paiement", render: (o) => PAYMENT_LABELS[o.paymentMethod] ?? o.paymentMethod ?? "—" },
  {
    key: "address",
    header: "Livraison",
    render: (o) => (
      <span className="line-clamp-2">{[o.shippingAddress, o.region].filter(Boolean).join(", ") || "—"}</span>
    ),
  },
  {
    key: "total",
    header: "Total",
    className: "whitespace-nowrap",
    render: (o) => <span className="font-semibold">{formatCurrency(o.totalFCFA, currency)}</span>,
  },
  {
    key: "status",
    header: "Paiement / suivi",
    render: (o) => (
      <span className="flex flex-wrap items-center gap-1.5">
        <BusinessStatus status={o.paymentStatus} />
        {o.status && (
          <Badge tone={o.status === "ANNULEE" ? "danger" : o.status === "LIVREE" ? "success" : "neutral"}>
            {ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status}
          </Badge>
        )}
        {o.status === "ANNULEE" && o.cancelReason && (
          <span className="w-full text-[11.5px] text-ink-500">
            {cancellationText(o.cancelReason as CancelReason, o.cancelComment)}
          </span>
        )}
      </span>
    ),
  },
];
