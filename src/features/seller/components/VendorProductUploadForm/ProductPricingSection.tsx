/** Étape 3 du formulaire produit : prix, stock, garantie, livraison et visibilité. */
import React from "react";
import { formatCurrency } from "@/config/constants";
import { Input, Select } from "@/shared/ui";
import type { ProductStatus } from "@/services/api/contract/domains/shop.types";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import type { VendorProductForm } from "./useVendorProductForm";

export const ProductPricingSection: React.FC<{ form: VendorProductForm; product?: any; currency: "FCFA" | "EUR" }> = ({
  form,
  product,
  currency,
}) => {
  const { price, setPrice, stock, setStock, warranty, setWarranty, delivery, setDelivery } = form;
  const { status, setStatus, errors, clearError, previewPrice } = form;
  return (
    <FormSection step={3} title="Prix, stock & conditions">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Prix de vente (FCFA)"
          required
          type="number"
          inputMode="numeric"
          name="priceFCFA"
          min={1}
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            clearError("priceFCFA");
          }}
          placeholder="Ex. 420000"
          error={errors.priceFCFA}
          hint={previewPrice > 0 && currency === "EUR" ? `≈ ${formatCurrency(previewPrice, "EUR")}` : undefined}
        />
        <Input
          label="Quantité en stock"
          name="stock"
          required
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={stock}
          onChange={(e) => {
            setStock(e.target.value);
            clearError("stock");
          }}
          error={errors.stock}
        />
        <Input
          label="Garantie"
          name="specs.Garantie"
          value={warranty}
          onChange={(e) => setWarranty(e.target.value)}
          placeholder="Ex. 12 mois constructeur"
          error={errors["specs.Garantie"]}
        />
        <Input
          label="Livraison"
          name="specs.Livraison"
          value={delivery}
          onChange={(e) => setDelivery(e.target.value)}
          placeholder="Ex. 24 à 48 h à Dakar"
          error={errors["specs.Livraison"]}
        />
        {product?.status === "SUSPENDU" ? (
          <p className="text-[13px] text-danger-500 sm:col-span-2">
            Produit suspendu par SEN AURA TECH : contactez l'équipe pour le réactiver.
          </p>
        ) : (
          <Select
            label="Visibilité"
            name="status"
            className="sm:col-span-2"
            value={status}
            onChange={(e) => setStatus(e.target.value as Exclude<ProductStatus, "SUSPENDU">)}
            options={[
              { value: "PUBLIE", label: "Publié — visible dans la boutique" },
              { value: "BROUILLON", label: "Brouillon — masqué de la boutique" },
            ]}
            error={errors.status}
          />
        )}
      </div>
    </FormSection>
  );
};
