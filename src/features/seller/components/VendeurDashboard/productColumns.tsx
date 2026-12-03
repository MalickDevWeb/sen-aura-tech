/** Colonnes, filtre de stock et actions du tableau « Mes produits ». */
import React from "react";
import { Eye, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, Button, type DataTableColumn } from "@/shared/ui";
import { MediaThumb } from "@/shared/components/workspace/SpaceKit";
import { productMedia, productPrice } from "../../hooks/useVendorSpace";

export const LOW_STOCK = 3;
export type StockFilter = "all" | "in" | "low" | "out";

const stockBadge = (stock: number) =>
  stock <= 0 ? (
    <Badge tone="danger">Rupture</Badge>
  ) : stock <= LOW_STOCK ? (
    <Badge tone="warning">Stock faible</Badge>
  ) : (
    <Badge tone="success">En stock</Badge>
  );

interface ProductColumnsOptions {
  currency: "FCFA" | "EUR";
  busyId: string | null;
  onMedia: (product: any) => void;
  changeStock: (product: any, delta: number) => void;
}

export function buildProductColumns({
  currency,
  busyId,
  onMedia,
  changeStock,
}: ProductColumnsOptions): DataTableColumn<any>[] {
  return [
    {
      key: "product",
      header: "Produit",
      primary: true,
      render: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          <MediaThumb url={productMedia(p)} type={p.mediaType} alt={p.name || p.title} onClick={() => onMedia(p)} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy-900">{p.name || p.title}</p>
            <p className="truncate text-[12.5px] text-ink-500">{[p.category, p.brand].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
      ),
    },
    {
      key: "price",
      header: "Prix",
      align: "right",
      render: (p) => <span className="font-semibold">{formatCurrency(productPrice(p), currency)}</span>,
    },
    {
      key: "stock",
      header: "Stock",
      align: "center",
      render: (p) => (
        <div className="inline-flex items-center gap-1 rounded-full border border-ink-200 p-0.5">
          <button
            type="button"
            onClick={() => changeStock(p, -1)}
            disabled={busyId === p.id || (Number(p.stock) || 0) <= 0}
            aria-label={`Retirer une unité de ${p.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-navy-900 hover:bg-ink-100 disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-8 text-center text-[13.5px] font-semibold tabular-nums">{Number(p.stock) || 0}</span>
          <button
            type="button"
            onClick={() => changeStock(p, 1)}
            disabled={busyId === p.id}
            aria-label={`Ajouter une unité à ${p.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-navy-900 hover:bg-ink-100 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
    { key: "status", header: "Disponibilité", render: (p) => stockBadge(Number(p.stock) || 0) },
  ];
}

interface ProductActionHandlers {
  onMedia: (product: any) => void;
  onEdit: (product: any) => void;
  onDelete: (product: any) => void;
}

export const renderProductActions = (h: ProductActionHandlers) => (p: any) => (
  <>
    <Button
      size="icon"
      variant="ghost"
      aria-label={`Voir les médias de ${p.name}`}
      title="Médias"
      onClick={() => h.onMedia(p)}
    >
      <Eye className="h-4 w-4" />
    </Button>
    <Button size="icon" variant="ghost" aria-label={`Modifier ${p.name}`} title="Modifier" onClick={() => h.onEdit(p)}>
      <Pencil className="h-4 w-4" />
    </Button>
    <Button
      size="icon"
      variant="ghost"
      aria-label={`Supprimer ${p.name}`}
      title="Supprimer"
      className="text-danger-500"
      onClick={() => h.onDelete(p)}
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  </>
);
