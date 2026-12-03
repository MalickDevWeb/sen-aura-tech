/** Onglet « Produits & stocks » : compteurs, filtre de stock, recherche et tableau des produits. */
import React from "react";
import { Boxes, Package, PackageX, Plus, ShoppingBag } from "lucide-react";
import { Button, Chips, EmptyState, StatCard, inputClass, DataTable, type DataTableColumn } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import type { StockFilter } from "./productColumns";

interface StockOverviewProps {
  products: any[];
  loading: boolean;
  filteredProducts: any[];
  totalUnits: number;
  outOfStock: number;
  pendingOrders: number;
  stockFilter: StockFilter;
  setStockFilter: (filter: StockFilter) => void;
  query: string;
  setQuery: (query: string) => void;
  columns: DataTableColumn<any>[];
  actions: (product: any) => React.ReactNode;
  setVendeurTab: (tab: string) => void;
}

export const StockOverview: React.FC<StockOverviewProps> = ({
  products,
  loading,
  filteredProducts,
  totalUnits,
  outOfStock,
  pendingOrders,
  stockFilter,
  setStockFilter,
  query,
  setQuery,
  columns,
  actions,
  setVendeurTab,
}) => (
  <>
    <TabHeader
      title="Produits & stocks"
      subtitle="Gérez votre catalogue, vos quantités disponibles et vos médias."
      actions={
        <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setVendeurTab("add_product")}>
          Publier un produit
        </Button>
      }
    />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard icon={<Package className="h-5 w-5" />} value={products.length} label="Produits" tone="navy" />
      <StatCard icon={<Boxes className="h-5 w-5" />} value={totalUnits} label="Unités en stock" tone="info" />
      <StatCard
        icon={<PackageX className="h-5 w-5" />}
        value={outOfStock}
        label="En rupture"
        tone="gold"
        onClick={() => setStockFilter("out")}
      />
      <StatCard
        icon={<ShoppingBag className="h-5 w-5" />}
        value={pendingOrders}
        label="Commandes à traiter"
        tone="success"
        onClick={() => setVendeurTab("orders")}
      />
    </div>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Chips<StockFilter>
        items={[
          { id: "all", label: `Tous (${products.length})` },
          { id: "in", label: "En stock" },
          { id: "low", label: "Stock faible" },
          { id: "out", label: "Rupture" },
        ]}
        value={stockFilter}
        onChange={setStockFilter}
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher un produit…"
        aria-label="Rechercher un produit"
        className={`${inputClass} sm:w-64`}
      />
    </div>
    <DataTable
      label="Mes produits"
      rows={filteredProducts}
      columns={columns}
      rowKey={(p) => String(p.id)}
      actions={actions}
      loading={loading}
      empty={
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title={products.length ? "Aucun produit ne correspond à ce filtre" : "Votre catalogue est vide"}
          text={
            products.length
              ? undefined
              : "Publiez votre premier produit avec ses photos ou sa vidéo pour le rendre visible dans la boutique."
          }
          action={
            !products.length && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => setVendeurTab("add_product")}
              >
                Publier un produit
              </Button>
            )
          }
        />
      }
    />
  </>
);
