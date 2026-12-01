/**
 * Espace Vendeur (boutique) — le menu est rendu par DashboardLayout (config/menus.ts).
 * Onglets : stock · add_product · orders · analytics · profile.
 * Données réelles : useVendorSpace (/api/vendor/products, /api/vendor/orders).
 */
import React, { useMemo, useState } from "react";
import { Boxes, Eye, Minus, Package, PackageX, Pencil, Plus, ShoppingBag, Trash2, TrendingUp, Wallet } from "lucide-react";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import { getActiveSystemConfig } from "@/config/system-config";
import { Badge, Button, Card, CardHeader, Chips, ConfirmDialog, EmptyState, StatCard, inputClass, Chart, DataTable, Notice, dailySeries, type DataTableColumn } from "@/shared/ui";
import { VendorProductUploadForm } from "./VendorProductUploadForm";
import { ORDER_STATUSES, normalizeOrderStatus, orderItemsLabel, orderTotal, productMedia, productPrice, useVendorSpace } from "../hooks/useVendorSpace";
import { VendeurProfileEditor } from "./VendeurProfileEditor";
import { MediaThumb, TrialNotice } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";
import { ORDER_STATUS_LABELS, vendorNextStatuses, type OrderStatus } from "@/domains/commerce";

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
  stock <= 0 ? <Badge tone="danger">Rupture</Badge> : stock <= LOW_STOCK ? <Badge tone="warning">Stock faible</Badge> : <Badge tone="success">En stock</Badge>;

export const VendeurDashboard: React.FC<VendeurDashboardProps> = ({ vendeurTab, setVendeurTab, currency, setConfirmConfig, setSelectedVendorProductForMedia }) => {
  const v = useVendorSpace();
  const tab = vendeurTab === "catalog" ? "stock" : vendeurTab === "payouts" ? "analytics" : vendeurTab;

  const [editing, setEditing] = useState<any | null>(null);
  const [toDelete, setToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [query, setQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");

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

  const filteredOrders = useMemo(
    () => (orderFilter === "all" ? v.orders : v.orders.filter((o) => normalizeOrderStatus(o.status) === orderFilter)),
    [v.orders, orderFilter]
  );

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

  const changeOrderStatus = async (o: any, status: string) => {
    setBusyId(o.id);
    setActionError(null);
    const r = await v.updateOrderStatus(o.id, status);
    setBusyId(null);
    if (!r.ok) setActionError(`Statut non mis à jour : ${r.error}`);
  };

  /* ---------- Colonnes ---------- */
  const productColumns: DataTableColumn<any>[] = [
    {
      key: "product",
      header: "Produit",
      primary: true,
      render: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          <MediaThumb url={productMedia(p)} type={p.mediaType} alt={p.name || p.title} onClick={() => setSelectedVendorProductForMedia(p)} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy-900">{p.name || p.title}</p>
            <p className="truncate text-[12.5px] text-ink-500">{[p.category, p.brand].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
      ),
    },
    { key: "price", header: "Prix", align: "right", render: (p) => <span className="font-semibold">{formatCurrency(productPrice(p), currency)}</span> },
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
      <Button size="icon" variant="ghost" aria-label={`Voir les médias de ${p.name}`} title="Médias" onClick={() => setSelectedVendorProductForMedia(p)}>
        <Eye className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" aria-label={`Modifier ${p.name}`} title="Modifier" onClick={() => setEditing(p)}>
        <Pencil className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" aria-label={`Supprimer ${p.name}`} title="Supprimer" className="text-danger-500" onClick={() => setToDelete(p)}>
        <Trash2 className="h-4 w-4" />
      </Button>
    </>
  );

  const orderColumns: DataTableColumn<any>[] = [
    {
      key: "order",
      header: "Commande",
      primary: true,
      render: (o) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-navy-900">{orderItemsLabel(o)}</p>
          <p className="truncate text-[12.5px] text-ink-500">
            N° {o.id} · {formatDate(o.createdAt) || "—"}
          </p>
          {o.isShared && (
            <Badge tone="info" className="mt-1">
              Commande partagée (vos articles uniquement)
            </Badge>
          )}
        </div>
      ),
    },
    { key: "client", header: "Client", render: (o) => <span className="block truncate">{o.userName || o.client || "—"}</span> },
    { key: "total", header: "Votre part", align: "right", render: (o) => <span className="font-semibold">{formatCurrency(orderTotal(o), currency)}</span> },
    { key: "status", header: "Statut", render: (o) => <BusinessStatus status={normalizeOrderStatus(o.status)} labels={ORDER_STATUS_LABELS} /> },
  ];

  // Seuls les passages permis par le domaine Commerce sont proposés (ex. une commande expédiée ne peut plus être annulée).
  const orderActions = (o: any) => {
    const current = normalizeOrderStatus(o.status) as OrderStatus;
    const choices = vendorNextStatuses(current, !!o.isShared);
    return o.canUpdateStatus === false || choices.length === 0 ? (
      <span className="block max-w-[11rem] text-right text-[12px] leading-snug text-ink-500">
        {o.isShared ? "Statut géré par SEN AURA TECH (commande partagée)" : "Commande clôturée"}
      </span>
    ) : (
    <select
      aria-label={`Changer le statut de la commande ${o.id}`}
      value={normalizeOrderStatus(o.status)}
      disabled={busyId === o.id}
      onChange={(e) => changeOrderStatus(o, e.target.value)}
      className={`${inputClass} h-9 w-40 rounded-full px-3 text-[13px]`}
    >
      <option value={current}>{ORDER_STATUS_LABELS[current] ?? o.status}</option>
      {choices.map((value) => (
        <option key={value} value={value}>
          {ORDER_STATUS_LABELS[value]}
        </option>
      ))}
    </select>
    );
  };

  /* ---------- Analytics (commandes réelles uniquement) ---------- */
  const validOrders = v.orders.filter((o) => normalizeOrderStatus(o.status) !== "ANNULEE");
  const revenue = validOrders.reduce((s, o) => s + orderTotal(o), 0);
  const commissionPct = Number(getActiveSystemConfig().commissions?.marketplaceVendorPercent) || 0;
  const series = useMemo(() => dailySeries(validOrders, (o) => o.createdAt, { value: orderTotal, days: 30 }), [validOrders]);
  const revenue30 = series.reduce((s, d) => s + d.value, 0);
  const topProducts = useMemo(() => {
    const m = new Map<string, { name: string; qty: number; amount: number }>();
    for (const o of validOrders) {
      for (const it of Array.isArray(o.items) ? o.items : []) {
        const name = it?.product?.name;
        if (!name) continue;
        const qty = Number(it.quantity) || 1;
        const cur = m.get(name) || { name, qty: 0, amount: 0 };
        cur.qty += qty;
        cur.amount += qty * (Number(it?.lineTotalFCFA ? it.lineTotalFCFA / qty : it?.product?.priceFCFA) || 0);
        m.set(name, cur);
      }
    }
    return [...m.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [validOrders]);

  const subscribe = () =>
    setConfirmConfig({
      isAlert: true,
      title: "Abonnement vendeur",
      message: `Pour garder votre boutique active après l'essai gratuit, réglez l'abonnement de votre formule vendeur par Wave ou Orange Money au ${getActiveSystemConfig().contacts?.whatsapp || "numéro SEN AURA TECH"}.`,
      onConfirm: () => {},
    });

  return (
    <div className="w-full min-w-0 space-y-5">
      {store.isProFreeTrialActive() && !store.currentUser.proApproved && <TrialNotice expiresAt={store.currentUser.trialExpiresAt} spaceLabel="Boutique" onSubscribe={subscribe} />}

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
                <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setVendeurTab("add_product")}>
                  Publier un produit
                </Button>
              }
            />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard icon={<Package className="h-5 w-5" />} value={v.products.length} label="Produits" tone="navy" />
              <StatCard icon={<Boxes className="h-5 w-5" />} value={totalUnits} label="Unités en stock" tone="info" />
              <StatCard icon={<PackageX className="h-5 w-5" />} value={outOfStock} label="En rupture" tone="gold" onClick={() => setStockFilter("out")} />
              <StatCard icon={<ShoppingBag className="h-5 w-5" />} value={pendingOrders} label="Commandes à traiter" tone="success" onClick={() => setVendeurTab("orders")} />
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
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un produit…" aria-label="Rechercher un produit" className={`${inputClass} sm:w-64`} />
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
                  text={v.products.length ? undefined : "Publiez votre premier produit avec ses photos ou sa vidéo pour le rendre visible dans la boutique."}
                  action={
                    !v.products.length && (
                      <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setVendeurTab("add_product")}>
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
          <TabHeader title="Publier un produit" subtitle="Renseignez la fiche, ajoutez vos médias puis publiez : le produit apparaît dans la boutique dès validation du serveur." />
          <VendorProductUploadForm currency={currency} onProductCreated={v.upsertProduct} onCancel={() => setVendeurTab("stock")} />
        </>
      )}

      {/* ---------------- Commandes reçues ---------------- */}
      {tab === "orders" && (
        <>
          <TabHeader title="Commandes reçues" subtitle="Suivez vos commandes et mettez à jour leur statut d'expédition." />
          <Chips
            items={[{ id: "all", label: `Toutes (${v.orders.length})` }, ...ORDER_STATUSES.map((s) => ({ id: s.value, label: s.label }))]}
            value={orderFilter}
            onChange={setOrderFilter}
          />
          <DataTable
            label="Commandes reçues"
            rows={filteredOrders}
            columns={orderColumns}
            rowKey={(o) => String(o.id)}
            actions={orderActions}
            loading={v.loading}
            empty={<EmptyState icon={<ShoppingBag className="h-5 w-5" />} title={v.orders.length ? "Aucune commande avec ce statut" : "Aucune commande pour le moment"} text={v.orders.length ? undefined : "Les commandes passées sur vos produits apparaîtront ici."} />}
          />
        </>
      )}

      {/* ---------------- Ventes & analytics ---------------- */}
      {tab === "analytics" && (
        <>
          <TabHeader title="Ventes & analytics" subtitle="Chiffres calculés à partir de vos commandes enregistrées (hors commandes annulées)." />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon={<TrendingUp className="h-5 w-5" />} value={formatCurrency(revenue, currency)} label="Chiffre d'affaires" tone="navy" />
            <StatCard icon={<ShoppingBag className="h-5 w-5" />} value={validOrders.length} label="Commandes" tone="info" />
            <StatCard icon={<Package className="h-5 w-5" />} value={formatCurrency(validOrders.length ? Math.round(revenue / validOrders.length) : 0, currency)} label="Panier moyen" tone="gold" />
            <StatCard
              icon={<Wallet className="h-5 w-5" />}
              value={formatCurrency(Math.round(revenue * (1 - commissionPct / 100)), currency)}
              label={`Net estimé (commission ${commissionPct} %)`}
              tone="success"
            />
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
            <Card className="min-w-0 lg:col-span-2">
              <CardHeader title="Chiffre d'affaires sur 30 jours" action={<span className="text-[13px] font-semibold text-navy-900">{formatCurrency(revenue30, currency)}</span>} />
              {revenue30 > 0 ? (
                <Chart variant="bar" height={230} periodHeader="Jour" points={series} formatValue={(n) => formatCurrency(n, currency)} label="Chiffre d'affaires par jour sur les 30 derniers jours" />
              ) : (
                <EmptyState icon={<TrendingUp className="h-5 w-5" />} title="Aucune vente sur les 30 derniers jours" text="Le graphique se remplira automatiquement avec vos prochaines commandes." />
              )}
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Produits les plus vendus" />
              {topProducts.length ? (
                <ol className="divide-y divide-ink-100">
                  {topProducts.map((t, i) => (
                    <li key={t.name} className="flex items-center gap-3 py-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-50 text-[12.5px] font-bold text-gold-700">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-navy-900">{t.name}</span>
                      <span className="shrink-0 text-[12.5px] text-ink-600">{t.qty} vendu{t.qty > 1 ? "s" : ""}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState title="Pas encore de ventes" />
              )}
            </Card>
          </div>
          {pendingOrders > 0 && (
            <Notice tone="info">
              {pendingOrders} commande{pendingOrders > 1 ? "s" : ""} en attente d'expédition.{" "}
              <button type="button" onClick={() => setVendeurTab("orders")} className="font-semibold underline underline-offset-2">
                Traiter
              </button>
            </Notice>
          )}
        </>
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
        message={toDelete ? `« ${toDelete.name || toDelete.title} » sera retiré définitivement du catalogue.` : undefined}
        confirmLabel="Supprimer"
      />
    </div>
  );
};
