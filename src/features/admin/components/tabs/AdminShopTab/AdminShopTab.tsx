/**
 * Boutique & ventes (admin) : catalogue officiel et suivi des commandes, via `shopApi` (domaine boutique).
 * Formulaires validés avec les schémas du contrat (adminProductCreateSchema / adminProductUpdateSchema /
 * adminOrderUpdateSchema), revalidés par le serveur.
 */
import React, { useState } from "react";
import { Boxes, Package, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useRights } from "@/shared/shell";
import { shopApi } from "@/services/api/endpoints/shop";
import {
  adminOrderUpdateSchema,
  adminProductCreateSchema,
  adminProductUpdateSchema,
} from "@/services/api/contract/domains/shop.schemas";
import type { AdminOrderUpdateDTO } from "@/services/api/contract/domains/shop.types";
import { validate } from "@/shared/validation";
import { Button, Card, CardHeader, DataTable, runBatchAction, useNotice } from "@/shared/ui";
import { AdminFormDialog } from "../../AdminFormDialog";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";
import { allowIf } from "../../../hooks/teamGate";
import { type AdminDashboardProps } from "../../../types";
import {
  PRODUCT_FIELDS,
  STOCK_FIELDS,
  orderColumns as buildOrderColumns,
  productColumns as buildProductColumns,
} from "./columns";
import { orderActions } from "./orderActions";
import { useProductTrash } from "./useProductTrash";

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
  const deleteProduct = useProductTrash(adminProducts, setProducts, confirm, notify);
  const confirmWithPin = useBulkPinAction(confirm, notify);
  const bulkDeleteProducts = (rows: any[], clear: () => void) =>
    confirmWithPin({
      title: `Supprimer ${rows.length} produit${rows.length > 1 ? "s" : ""} ?`,
      message: "Les produits sélectionnés seront déplacés dans la corbeille.",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const deletedIds = new Set<string>();
        const res = await runBatchAction(rows, async (p) => {
          const r = await shopApi.adminDeleteProduct(String(p.id), pin);
          if (r.ok) deletedIds.add(String(p.id));
          return r;
        });
        if (deletedIds.size > 0) setProducts(adminProducts.filter((item) => !deletedIds.has(String(item.id))));
        if (res.failed > 0) notify("error", `${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} produit(s) déplacé(s) dans la corbeille.`);
        clear();
      },
    });
  const can = useRights({
    readProducts: ["commerce.produits", "lire"],
    create: ["commerce.produits", "creer"],
    edit: ["commerce.produits", "modifier"],
    remove: ["commerce.produits", "supprimer"],
    readOrders: ["commerce.commandes", "lire"],
    editOrder: ["commerce.commandes", "modifier"],
  });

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

  const updateOrder = async (o: any, change: AdminOrderUpdateDTO, done: string) => {
    const checked = validate(adminOrderUpdateSchema, change);
    if (!checked.ok) return notify("error", Object.values(checked.errors)[0] || "Statut invalide.");
    const res = await shopApi.adminUpdateOrder(String(o.id), checked.data);
    if (!res.ok || !res.data?.order) return notify("error", `Commande #${o.id} : ${res.error}`);
    const updated = res.data.order;
    setAdminOrders?.(adminOrders.map((item) => (item.id === o.id ? { ...item, ...updated } : item)));
    notify("success", done);
  };
  const productColumns = buildProductColumns(currency);
  const orderColumns = buildOrderColumns(currency);

  return (
    <div className="space-y-5">
      {noticeEl}
      {can.readProducts && (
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
              { id: "IN", label: "En stock", match: (p) => p.stock > 0 },
              { id: "OUT", label: "En rupture", match: (p) => !(p.stock > 0) },
            ]}
            bulkActions={
              can.remove
                ? [{ label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: bulkDeleteProducts }]
                : undefined
            }
            toolbar={
              can.create && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setCreating(true)}
                >
                  Ajouter un produit
                </Button>
              )
            }
            actions={[
              allowIf(can.edit, {
                label: "Modifier le stock",
                icon: <Boxes className="h-4 w-4" />,
                onClick: setStockTarget,
              }),
              allowIf(can.remove, {
                label: "Supprimer",
                icon: <Trash2 className="h-4 w-4" />,
                tone: "danger",
                onClick: deleteProduct,
              }),
            ]}
            empty={{
              icon: <Package className="h-5 w-5" />,
              title: "Catalogue vide",
              text: "Ajoutez un premier produit pour l'afficher dans la boutique.",
            }}
          />
        </Card>
      )}

      {can.readOrders && (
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
            actions={orderActions({ confirm, updateOrder, currency, canEdit: can.editOrder })}
            empty={{
              icon: <ShoppingBag className="h-5 w-5" />,
              title: "Aucune commande",
              text: "Les commandes passées dans la boutique apparaîtront ici.",
            }}
          />
        </Card>
      )}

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
