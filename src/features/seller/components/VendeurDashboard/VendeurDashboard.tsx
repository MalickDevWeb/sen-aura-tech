/**
 * Espace Vendeur (boutique) — le menu est rendu par DashboardLayout (config/menus.ts).
 * Onglets : stock · add_product · orders · analytics · profile.
 * Données réelles : useVendorSpace (/api/vendor/products, /api/vendor/orders).
 */
import React, { useMemo, useState } from "react";
import { Boxes, Eye, Minus, Package, PackageX, Pencil, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import { getActiveSystemConfig } from "@/config/system-config";
import {
  Badge,
  Button,
  Chips,
  ConfirmDialog,
  EmptyState,
  StatCard,
  inputClass,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import { VendorProductUploadForm } from "../VendorProductUploadForm";
import { normalizeOrderStatus, productMedia, productPrice, useVendorSpace } from "../../hooks/useVendorSpace";
import { VendeurProfileEditor } from "../VendeurProfileEditor";
import { VendorAnalyticsTab } from "./VendorAnalyticsTab";
import { VendorOrdersTab } from "./VendorOrdersTab";
import { MediaThumb, TrialNotice } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";

interface VendeurDashboardProps {
  vendeurTab: string;
  setVendeurTab: (tab: string) => void;
  currency: "FCFA" | "EUR";
  onNavigate?: (view: string) => void;
  setConfirmConfig: (config: any) => void;
  setSelectedVendorProductForMedia: (product: any) => void;
}

const LOW_STOCK = 3;
type StockFilter = "all" | "in" | "low" | "out";

const stockBadge = (stock: number) =>
  stock <= 0 ? (
    <Badge tone="danger">Rupture</Badge>
  ) : stock <= LOW_STOCK ? (
    <Badge tone="warning">Stock faible</Badge>
  ) : (
    <Badge tone="success">En stock</Badge>
  );

export const VendeurDashboard: React.FC<VendeurDashboardProps> = ({
  vendeurTab,
  setVendeurTab,
  currency,
  setConfirmConfig,
  setSelectedVendorProductForMedia,
}) => {
  const v = useVendorSpace();
  const tab = vendeurTab === "catalog" ? "stock" : vendeurTab === "payouts" ? "analytics" : vendeurTab;

  const [editing, setEditing] = useState<any | null>(null);
  const [toDelete, setToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [query, setQuery] = useState("");

  const totalUnits = v.products.reduce((s, p) => s + (Number(p.stock) || 0), 0);
  const outOfStock = v.products.filter((p) => (Number(p.stock) || 0) <= 0).length;
  const pendingOrders = v.orders.filter((o) => normalizeOrderStatus(o.status) === "EN_ATTENTE").length;

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return v.products.filter((p) => {
      const s = Number(p.stock) || 0;
      if (stockFilter === "in" && s <= LOW_STOCK) return false;
      if (stockFilter === "low" && (s <= 0 || s > LOW_STOCK)) return false;
      if (stockFilter === "out" && s > 0) return false;
      return !q || `${p.name} ${p.category} ${p.brand}`.toLowerCase().includes(q);
    });
  }, [v.products, stockFilter, query]);

  const changeStock = async (p: any, delta: number) => {
    const next = Math.max(0, (Number(p.stock) || 0) + delta);
    setBusyId(p.id);
    setActionError(null);
    const r = await v.updateStock(p.id, next);
    setBusyId(null);
    if (!r.ok) setActionError(`Stock non mis à jour : ${r.error}`);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const r = await v.deleteProduct(toDelete.id);
    setDeleting(false);
    if (!r.ok) setActionError(`Suppression impossible : ${r.error}`);
    setToDelete(null);
  };

  /* ---------- Colonnes ---------- */
  const productColumns: DataTableColumn<any>[] = [
    {
      key: "product",
      header: "Produit",
      primary: true,
      render: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          <MediaThumb
            url={productMedia(p)}
            type={p.mediaType}
            alt={p.name || p.title}
            onClick={() => setSelectedVendorProductForMedia(p)}
          />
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

  const productActions = (p: any) => (
    <>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Voir les médias de ${p.name}`}
        title="Médias"
        onClick={() => setSelectedVendorProductForMedia(p)}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Modifier ${p.name}`}
        title="Modifier"
        onClick={() => setEditing(p)}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Supprimer ${p.name}`}
        title="Supprimer"
        className="text-danger-500"
        onClick={() => setToDelete(p)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </>
  );

  const subscribe = () =>
    setConfirmConfig({
      isAlert: true,
      title: "Abonnement vendeur",
      message: `Pour garder votre boutique active après l'essai gratuit, réglez l'abonnement de votre formule vendeur par Wave ou Orange Money au ${getActiveSystemConfig().contacts?.whatsapp || "numéro SEN AURA TECH"}.`,
      onConfirm: () => {},
    });

  return (
    <div className="w-full min-w-0 space-y-5">
      {store.isProFreeTrialActive() && !store.currentUser.proApproved && (
        <TrialNotice expiresAt={store.currentUser.trialExpiresAt} spaceLabel="Boutique" onSubscribe={subscribe} />
      )}

      {(v.loadError || actionError) && (
        <Notice tone="error" onClose={actionError ? () => setActionError(null) : undefined}>
          {actionError || `Données indisponibles : ${v.loadError}`}{" "}
          {!actionError && (
            <button type="button" onClick={v.reload} className="font-semibold underline underline-offset-2">
              Réessayer
            </button>
          )}
        </Notice>
      )}

      {/* ---------------- Produits & stocks ---------------- */}
      {tab === "stock" &&
        (editing ? (
          <>
            <TabHeader title="Modifier le produit" subtitle={editing.name || editing.title} />
            <VendorProductUploadForm
              key={editing.id}
              product={editing}
              currency={currency}
              onProductCreated={(p) => {
                v.upsertProduct(p);
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          </>
        ) : (
          <>
            <TabHeader
              title="Produits & stocks"
              subtitle="Gérez votre catalogue, vos quantités disponibles et vos médias."
              actions={
                <Button
                  variant="secondary"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setVendeurTab("add_product")}
                >
                  Publier un produit
                </Button>
              }
            />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard icon={<Package className="h-5 w-5" />} value={v.products.length} label="Produits" tone="navy" />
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
                  { id: "all", label: `Tous (${v.products.length})` },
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
              columns={productColumns}
              rowKey={(p) => String(p.id)}
              actions={productActions}
              loading={v.loading}
              empty={
                <EmptyState
                  icon={<Package className="h-5 w-5" />}
                  title={v.products.length ? "Aucun produit ne correspond à ce filtre" : "Votre catalogue est vide"}
                  text={
                    v.products.length
                      ? undefined
                      : "Publiez votre premier produit avec ses photos ou sa vidéo pour le rendre visible dans la boutique."
                  }
                  action={
                    !v.products.length && (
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
        ))}

      {/* ---------------- Publier un produit ---------------- */}
      {tab === "add_product" && (
        <>
          <TabHeader
            title="Publier un produit"
            subtitle="Renseignez la fiche, ajoutez vos médias puis publiez : le produit apparaît dans la boutique dès validation du serveur."
          />
          <VendorProductUploadForm
            currency={currency}
            onProductCreated={v.upsertProduct}
            onCancel={() => setVendeurTab("stock")}
          />
        </>
      )}

      {/* ---------------- Commandes reçues ---------------- */}
      {tab === "orders" && <VendorOrdersTab v={v} currency={currency} onError={setActionError} />}

      {/* ---------------- Ventes & analytics ---------------- */}
      {tab === "analytics" && (
        <VendorAnalyticsTab
          orders={v.orders}
          currency={currency}
          pendingOrders={pendingOrders}
          onGoOrders={() => setVendeurTab("orders")}
        />
      )}

      {/* ---------------- Fiche boutique ---------------- */}
      {tab === "profile" && <VendeurProfileEditor currency={currency} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        danger
        title="Supprimer ce produit ?"
        message={
          toDelete ? `« ${toDelete.name || toDelete.title} » sera retiré définitivement du catalogue.` : undefined
        }
        confirmLabel="Supprimer"
      />
    </div>
  );
};
