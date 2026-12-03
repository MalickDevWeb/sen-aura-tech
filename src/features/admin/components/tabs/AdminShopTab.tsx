/**
 * Boutique & ventes (admin) : catalogue officiel et suivi des commandes, via `shopApi` (domaine boutique).
 * Formulaires validés avec les schémas du contrat (adminProductCreateSchema / adminProductUpdateSchema /
 * adminOrderUpdateSchema), revalidés par le serveur.
 */
import React, { useState } from "react";
import { Ban, Boxes, CheckCircle2, Package, PackageCheck, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { shopApi } from "@/services/api/endpoints/shop";
import {
  adminOrderUpdateSchema,
  adminProductCreateSchema,
  adminProductUpdateSchema,
} from "@/services/api/contract/domains/shop.schemas";
import type { AdminOrderUpdateDTO } from "@/services/api/contract/domains/shop.types";
import { validate } from "@/shared/validation";
import { formatCurrency } from "@/config/constants";
import { Badge, Button, Card, CardHeader, DataTable, type DataTableColumn, useNotice } from "@/shared/ui";
import { AdminFormDialog, type AdminField } from "../AdminFormDialog";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { ORDER_STATUS_LABELS, checkOrderStatusChange, type OrderStatus } from "@/domains/commerce";
import { type AdminDashboardProps } from "../../types";
import { formatDate } from "@/shared/utils/format";

const PRODUCT_FIELDS: AdminField[] = [
  { name: "name", label: "Nom du produit", required: true },
  { name: "category", label: "Catégorie", required: true, placeholder: "Ex. Solaire & Énergie" },
  { name: "brand", label: "Marque" },
  { name: "priceFCFA", label: "Prix unitaire (FCFA)", type: "number", required: true, min: 0 },
  { name: "stock", label: "Stock", type: "number", required: true, min: 0 },
  { name: "mainMediaUrl", label: "Image (URL)", type: "url", placeholder: "https://…", hint: "Facultatif" },
  { name: "description", label: "Description", type: "textarea" },
];

const STOCK_FIELDS: AdminField[] = [{ name: "stock", label: "Nouveau stock", type: "number", required: true, min: 0 }];

const PAYMENT_LABELS: Record<string, string> = {
  wave: "Wave",
  orange_money: "Orange Money",
  free_money: "Free Money",
  card: "Carte",
};

/** Une action de statut n'est proposée que si le cycle du domaine Commerce la permet (même règle que le serveur). */
const canMoveTo = (o: { status?: string }, next: OrderStatus) =>
  checkOrderStatusChange((o.status || "EN_ATTENTE") as OrderStatus, next) === null;

export const AdminShopTab: React.FC<AdminDashboardProps> = ({
  adminProducts = [],
  setAdminProducts,
  productSearch = "",
  setProductSearch,
  adminOrders = [],
  setAdminOrders,
  currency,
}) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const [creating, setCreating] = useState(false);
  const [stockTarget, setStockTarget] = useState<any | null>(null);
  const setProducts = (list: any[]) => setAdminProducts?.(list);

  const createProduct = async (_v: Record<string, string>, data: any) => {
    const res = await shopApi.adminCreateProduct(data);
    if (!res.ok || !res.data?.product)
      return { error: `Produit non enregistré : ${res.error}`, fieldErrors: (res.data as any)?.fieldErrors };
    setProducts([res.data.product, ...adminProducts]);
    notify("success", `Produit « ${res.data.product.name} » ajouté au catalogue.`);
  };

  const updateStock = async (_v: Record<string, string>, data: any) => {
    const p = stockTarget;
    const res = await shopApi.adminUpdateProduct(String(p.id), { stock: data.stock });
    if (!res.ok) return { error: `Stock non modifié : ${res.error}`, fieldErrors: (res.data as any)?.fieldErrors };
    setProducts(adminProducts.map((item) => (item.id === p.id ? { ...item, stock: data.stock } : item)));
    notify("success", `Stock de « ${p.name} » mis à jour (${data.stock}).`);
  };

  const deleteProduct = (p: any) =>
    confirm({
      title: "Supprimer ce produit ?",
      message: `« ${p.name} » sera retiré du catalogue.`,
      danger: true,
      onConfirm: async () => {
        const res = await shopApi.adminDeleteProduct(String(p.id));
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        setProducts(adminProducts.filter((item) => item.id !== p.id));
        notify("success", `« ${p.name} » supprimé.`);
      },
    });

  /** Paiement Wave / Orange Money confirmé à la main, statut logistique : jamais automatique. */
  const updateOrder = async (o: any, change: AdminOrderUpdateDTO, done: string) => {
    const checked = validate(adminOrderUpdateSchema, change);
    if (!checked.ok) return notify("error", Object.values(checked.errors)[0] || "Statut invalide.");
    const res = await shopApi.adminUpdateOrder(String(o.id), checked.data);
    if (!res.ok || !res.data?.order) return notify("error", `Commande #${o.id} : ${res.error}`);
    const updated = res.data.order;
    setAdminOrders?.(adminOrders.map((item) => (item.id === o.id ? { ...item, ...updated } : item)));
    notify("success", done);
  };

  const productColumns: DataTableColumn<any>[] = [
    {
      key: "product",
      header: "Produit",
      primary: true,
      render: (p) => (
        <span className="flex min-w-0 items-center gap-3">
          {p.image || p.mainMediaUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image || p.mainMediaUrl}
              alt=""
              className="h-11 w-11 shrink-0 rounded-xl border border-ink-100 object-cover"
            />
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
      render: (p) => formatCurrency(Number(p.priceFCFA) || 0, currency),
    },
    {
      key: "stock",
      header: "Stock",
      render: (p) =>
        Number(p.stock) > 0 ? <span className="font-semibold">{p.stock}</span> : <Badge tone="danger">Rupture</Badge>,
    },
  ];

  const orderColumns: DataTableColumn<any>[] = [
    {
      key: "order",
      header: "Commande",
      primary: true,
      render: (o) => (
        <span className="block">
          <span className="block font-semibold text-navy-900">#{o.id}</span>
          <span className="block text-[12.5px] text-ink-600">{o.userName || "Client"}</span>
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
      render: (o) => <span className="font-semibold">{formatCurrency(Number(o.totalFCFA) || 0, currency)}</span>,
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
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader title={`Catalogue produits (${adminProducts.length})`} />
        <DataTable
          pageSize={10}
          label="Catalogue produits"
          rows={adminProducts}
          rowKey={(p) => String(p.id)}
          columns={productColumns}
          searchText={(p) => `${p.name} ${p.category} ${p.brand ?? ""}`}
          searchPlaceholder="Rechercher un produit…"
          search={productSearch}
          onSearchChange={setProductSearch}
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "IN", label: "En stock", match: (p) => Number(p.stock) > 0 },
            { id: "OUT", label: "En rupture", match: (p) => !(Number(p.stock) > 0) },
          ]}
          toolbar={
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
              Ajouter un produit
            </Button>
          }
          actions={[
            { label: "Modifier le stock", icon: <Boxes className="h-4 w-4" />, onClick: setStockTarget },
            { label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: deleteProduct },
          ]}
          empty={{
            icon: <Package className="h-5 w-5" />,
            title: "Catalogue vide",
            text: "Ajoutez un premier produit pour l'afficher dans la boutique.",
          }}
        />
      </Card>

      <Card padding="lg">
        <CardHeader title={`Commandes clients (${adminOrders.length})`} />
        <DataTable
          pageSize={10}
          label="Commandes clients"
          rows={adminOrders}
          rowKey={(o) => String(o.id)}
          columns={orderColumns}
          searchText={(o) => `${o.id} ${o.userName ?? ""} ${o.shippingAddress ?? ""}`}
          searchPlaceholder="N° de commande ou client…"
          filters={[
            { id: "ALL", label: "Toutes" },
            { id: "PAID", label: "Payées", match: (o) => o.paymentStatus === "SUCCES" },
            { id: "PENDING", label: "En attente", match: (o) => o.paymentStatus === "EN_ATTENTE" },
            { id: "FAILED", label: "Échouées", match: (o) => o.paymentStatus === "ECHEC" },
          ]}
          actions={[
            {
              label: "Confirmer le paiement",
              icon: <CheckCircle2 className="h-4 w-4" />,
              tone: "primary",
              hidden: (o) => o.paymentStatus === "SUCCES" || o.status === "ANNULEE",
              onClick: (o) =>
                confirm({
                  title: "Confirmer le paiement ?",
                  message: `Confirmez uniquement si le paiement de ${formatCurrency(Number(o.totalFCFA) || 0, currency)} (réf. ${o.id}) a bien été reçu.`,
                  confirmLabel: "Paiement reçu",
                  onConfirm: () =>
                    updateOrder(o, { paymentStatus: "SUCCES" }, `Paiement de la commande #${o.id} confirmé.`),
                }),
            },
            {
              label: "Marquer expédiée",
              icon: <Truck className="h-4 w-4" />,
              hidden: (o) => o.paymentStatus !== "SUCCES" || o.status === "EXPEDIEE" || !canMoveTo(o, "EXPEDIEE"),
              onClick: (o) => updateOrder(o, { status: "EXPEDIEE" }, `Commande #${o.id} expédiée.`),
            },
            {
              label: "Marquer livrée",
              icon: <PackageCheck className="h-4 w-4" />,
              hidden: (o) => o.paymentStatus !== "SUCCES" || !canMoveTo(o, "LIVREE"),
              onClick: (o) => updateOrder(o, { status: "LIVREE" }, `Commande #${o.id} livrée.`),
            },
            {
              label: "Annuler",
              icon: <Ban className="h-4 w-4" />,
              tone: "danger",
              // Une commande expédiée, livrée ou déjà annulée ne s'annule plus
              hidden: (o) => !canMoveTo(o, "ANNULEE"),
              onClick: (o) =>
                confirm({
                  title: "Annuler cette commande ?",
                  message: `La commande #${o.id} de ${o.userName || "ce client"} sera annulée.`,
                  danger: true,
                  confirmLabel: "Annuler la commande",
                  onConfirm: () => updateOrder(o, { status: "ANNULEE" }, `Commande #${o.id} annulée.`),
                }),
            },
          ]}
          empty={{
            icon: <ShoppingBag className="h-5 w-5" />,
            title: "Aucune commande",
            text: "Les commandes passées dans la boutique apparaîtront ici.",
          }}
        />
      </Card>

      <AdminFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nouveau produit"
        fields={PRODUCT_FIELDS}
        schema={adminProductCreateSchema}
        submitLabel="Ajouter au catalogue"
        onSubmit={createProduct}
      />
      <AdminFormDialog
        open={!!stockTarget}
        onClose={() => setStockTarget(null)}
        title="Modifier le stock"
        description={stockTarget ? `${stockTarget.name} — stock actuel : ${stockTarget.stock ?? 0}` : undefined}
        fields={STOCK_FIELDS}
        schema={adminProductUpdateSchema}
        initial={stockTarget ? { stock: String(stockTarget.stock ?? 0) } : undefined}
        onSubmit={updateStock}
      />
      {confirmDialog}
    </div>
  );
};
