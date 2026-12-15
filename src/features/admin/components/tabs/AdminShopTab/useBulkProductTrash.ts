import { shopApi } from "@/services/api/endpoints/shop";
import { runBatchAction, type useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";

type Confirm = ReturnType<typeof useAdminConfirm>["confirm"];
type Notify = ReturnType<typeof useNotice>["notify"];

export function useBulkProductTrash(
  products: any[],
  setProducts: (products: any[]) => void,
  confirm: Confirm,
  notify: Notify,
) {
  const confirmWithPin = useBulkPinAction(confirm, notify);
  return (rows: any[], clear: () => void) =>
    confirmWithPin({
      title: `Supprimer ${rows.length} produit${rows.length > 1 ? "s" : ""} ?`,
      message: "Les produits sélectionnés seront déplacés dans la corbeille.",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const deletedIds = new Set<string>();
        const result = await runBatchAction(rows, async (product) => {
          const response = await shopApi.adminDeleteProduct(String(product.id), pin);
          if (response.ok) deletedIds.add(String(product.id));
          return response;
        });
        if (deletedIds.size > 0) setProducts(products.filter((item) => !deletedIds.has(String(item.id))));
        if (result.failed > 0)
          notify("error", `${result.succeeded} supprimé(s), ${result.failed} échec(s) : ${result.firstError}`);
        else notify("success", `${result.succeeded} produit(s) déplacé(s) dans la corbeille.`);
        clear();
      },
    });
}
