/**
 * Publier / modifier un produit vendeur.
 *   - création : vendorApi.createProduct (POST /api/vendor/products) ; modification : vendorApi.updateProduct
 *   - validation : schéma partagé (shop.schemas.ts), revalidé par le serveur (400 + fieldErrors)
 *   - médias : CloudinaryDropzone partagé (1 média principal photo/vidéo + 3 photos optionnelles)
 *   - aucune donnée inventée : rien n'est « publié » tant que le serveur n'a pas confirmé.
 */
import React from "react";
import { Send } from "lucide-react";
import PublishingProcessModal from "@/shared/components/PublishingProcessModal";
import { Button, Input, Select, Textarea, Notice } from "@/shared/ui";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import { CategoryManager } from "@/shared/components/CategoryManager";
import { useVendorProductForm } from "./useVendorProductForm";
import { ProductMediaSection } from "./ProductMediaSection";
import { ProductPricingSection } from "./ProductPricingSection";
import { ProductPreviewAside } from "./ProductPreviewAside";

interface VendorProductUploadFormProps {
  /** Appelé avec le produit renvoyé par le serveur (création ou modification) */
  onProductCreated: (product: any) => void;
  onCancel?: () => void;
  currency?: "FCFA" | "EUR";
  /** Produit existant à modifier (sinon : création) */
  product?: any;
}

export const VendorProductUploadForm: React.FC<VendorProductUploadFormProps> = ({
  onProductCreated,
  onCancel,
  currency = "FCFA",
  product,
}) => {
  const form = useVendorProductForm(product, onProductCreated);
  const { editing, title, setTitle, category, setCategory, brand, setBrand, description, setDescription } = form;
  const { mediaType, mainMediaUrl, price, status, errors, clearError, formError, setFormError, saving } = form;
  const { publish, setPublish, categoryOptions, reset, handleSubmit } = form;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <Notice tone="error" onClose={() => setFormError("")}>
          {formError}
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <FormSection
            step={1}
            title="Informations produit"
            description="Ce que l'acheteur verra en premier dans la boutique."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                className="sm:col-span-2"
                label="Nom du produit"
                name="name"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearError("name");
                }}
                placeholder="Ex. Onduleur hybride 5,5 kVA"
                error={errors.name}
              />
              <Select
                label="Catégorie"
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={categoryOptions}
                error={errors.category}
              />
              <div className="sm:col-span-2">
                <CategoryManager scope="products" onCreated={(created) => setCategory(created.label)} />
              </div>
              <Input
                label="Marque / fabricant"
                name="brand"
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  clearError("brand");
                }}
                placeholder="Ex. Growatt, Dahua, Dell"
                error={errors.brand}
              />
              <Textarea
                className="sm:col-span-2"
                label="Description"
                name="description"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearError("description");
                }}
                error={errors.description}
                placeholder="Caractéristiques, contenu du colis, compatibilité…"
              />
            </div>
          </FormSection>

          <ProductMediaSection form={form} />

          <ProductPricingSection form={form} product={product} currency={currency} />
        </div>

        {/* Aperçu de la fiche */}
        <ProductPreviewAside form={form} currency={currency} />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            Annuler
          </Button>
        )}
        <Button type="submit" variant="secondary" loading={saving} icon={<Send className="h-4 w-4" />}>
          {editing
            ? "Enregistrer les modifications"
            : status === "BROUILLON"
              ? "Enregistrer le brouillon"
              : "Publier le produit"}
        </Button>
      </div>

      {!editing && (
        <PublishingProcessModal
          isOpen={publish.open}
          status={publish.status}
          error={publish.error}
          onClose={() => {
            const done = publish.status === "success";
            setPublish({ open: false, status: "publishing" });
            if (done) reset();
          }}
          productData={{
            title: title.trim() || "Nouveau produit",
            category,
            priceFCFA: Number(price),
            mainMediaUrl,
            mediaType,
            type: "product",
          }}
          viewLabel="Voir mes produits"
          onViewProduct={() => {
            setPublish({ open: false, status: "publishing" });
            reset();
            onCancel?.();
          }}
        />
      )}
    </form>
  );
};
