/**
 * Espace Vendeur (boutique) — le menu est rendu par DashboardLayout (config/menus.ts).
 * Onglets : stock · add_product · orders · analytics · profile.
 * Données réelles : useVendorSpace (/api/vendor/products, /api/vendor/orders).
 */
import React, { useMemo, useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { getActiveSystemConfig } from "@/config/system-config";
import { ConfirmDialog, Notice, runBatchAction } from "@/shared/ui";
import { VendorProductUploadForm } from "../VendorProductUploadForm";
import { normalizeOrderStatus, useVendorSpace } from "../../hooks/useVendorSpace";
import { VendeurProfileEditor } from "../VendeurProfileEditor";
import { VendorAnalyticsTab } from "./VendorAnalyticsTab";
import { VendorOrdersTab } from "./VendorOrdersTab";
import { TrialNotice } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";
import { LOW_STOCK, buildProductColumns, renderProductActions, type StockFilter } from "./productColumns";
import { StockOverview } from "./StockOverview";

interface VendeurDashboardProps {
  vendeurTab: string;
  setVendeurTab: (tab: string) => void;
  currency: "FCFA" | "EUR";
  onNavigate?: (view: string) => void;
  setConfirmConfig: (config: any) => void;
  setSelectedVendorProductForMedia: (product: any) => void;
}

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

  const totalUnits = v.products.reduce((s, p) => s + p.stock, 0);
  const outOfStock = v.products.filter((p) => p.stock <= 0).length;
  const pendingOrders = v.orders.filter((o) => normalizeOrderStatus(o.status) === "EN_ATTENTE").length;

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return v.products.filter((p) => {
      const s = p.stock;
      if (stockFilter === "in" && s <= LOW_STOCK) return false;
      if (stockFilter === "low" && (s <= 0 || s > LOW_STOCK)) return false;
      if (stockFilter === "out" && s > 0) return false;
      return !q || `${p.name} ${p.category} ${p.brand}`.toLowerCase().includes(q);
    });
  }, [v.products, stockFilter, query]);

  const changeStock = async (p: any, delta: number) => {
    const next = Math.max(0, p.stock + delta);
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
  const productColumns = buildProductColumns({
    currency,
    busyId,
    onMedia: setSelectedVendorProductForMedia,
    changeStock,
  });
  const productActions = renderProductActions({
    onMedia: setSelectedVendorProductForMedia,
    onEdit: setEditing,
    onDelete: setToDelete,
  });

  const subscribe = () =>
    setConfirmConfig({
      isAlert: true,
      title: "Abonnement vendeur",
      message: `Pour garder votre boutique active après l'essai gratuit, réglez l'abonnement de votre formule vendeur par Wave ou Orange Money au ${getActiveSystemConfig().contacts?.whatsapp || "numéro SEN AURA TECH"}.`,
      onConfirm: () => {},
    });

  return (
    <div className="w-full min-w-0 space-y-5">
      {sessionActions.isProFreeTrialActive() && !getSession().user.proApproved && (
        <TrialNotice expiresAt={getSession().user.trialExpiresAt} spaceLabel="Boutique" onSubscribe={subscribe} />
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
          <StockOverview
            products={v.products}
            loading={v.loading}
            filteredProducts={filteredProducts}
            totalUnits={totalUnits}
            outOfStock={outOfStock}
            pendingOrders={pendingOrders}
            stockFilter={stockFilter}
            setStockFilter={setStockFilter}
            query={query}
            setQuery={setQuery}
            columns={productColumns}
            actions={productActions}
            onBulkDelete={async (rows) => {
              setActionError(null);
              const res = await runBatchAction(rows, (p) => v.deleteProduct(p.id));
              if (res.failed > 0)
                setActionError(`${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}`);
            }}
            setVendeurTab={setVendeurTab}
          />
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
