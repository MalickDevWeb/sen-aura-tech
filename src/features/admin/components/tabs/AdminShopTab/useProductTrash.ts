import { createElement, useState, type ChangeEvent } from "react";
import { shopApi } from "@/services/api/endpoints/shop";
import { useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";

export function useProductTrash(
  products: any[],
  setProducts: (next: any[]) => void,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  const [deletePin, setDeletePin] = useState("");

  return (product: any) => {
    setDeletePin("");
    return confirm({
      title: "Supprimer ce produit ?",
      message: `« ${product.name} » sera déplacé dans la corbeille.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "admin-product-trash-pin", className: "block text-sm font-semibold" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "admin-product-trash-pin",
          type: "text",
          inputMode: "numeric",
          autoComplete: "off",
          autoCorrect: "off",
          autoCapitalize: "off",
          spellCheck: false,
          maxLength: 4,
          value: deletePin,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setDeletePin(event.target.value.replace(/\D/g, "").slice(0, 4)),
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      onConfirm: async () => {
        if (!/^\d{4}$/.test(deletePin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const res = await shopApi.adminDeleteProduct(String(product.id), deletePin);
        setDeletePin("");
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        setProducts(products.filter((item) => item.id !== product.id));
        notify("success", `« ${product.name} » déplacé dans la corbeille.`);
      },
    });
  };
}
