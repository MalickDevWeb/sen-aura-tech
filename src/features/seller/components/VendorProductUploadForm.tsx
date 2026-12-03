/**
 * Publier / modifier un produit vendeur.
 *   - création : vendorApi.createProduct (POST /api/vendor/products) ; modification : vendorApi.updateProduct
 *   - validation : schéma partagé (shop.schemas.ts), revalidé par le serveur (400 + fieldErrors)
 *   - médias : CloudinaryDropzone partagé (1 média principal photo/vidéo + 3 photos optionnelles)
 *   - aucune donnée inventée : rien n'est « publié » tant que le serveur n'a pas confirmé.
 */
import React, { useState } from "react";
import { Image as ImageIcon, Send, Video } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import PublishingProcessModal, { PublishStatus } from "@/shared/components/PublishingProcessModal";
import { formatCurrency } from "@/config/constants";
import { Badge, Button, Card, Chips, Input, Select, Textarea, Notice } from "@/shared/ui";
import { vendorApi } from "@/services/api/endpoints/vendor";
import { vendorProductCreateSchema, vendorProductUpdateSchema } from "@/services/api/contract/domains/shop.schemas";
import type { ProductInputDTO, ProductStatus } from "@/services/api/contract/domains/shop.types";
import { useValidatedForm } from "@/shared/validation";
import { productMedia, productPrice } from "../hooks/useVendorSpace";
import { FormSection, MediaThumb } from "@/shared/components/workspace/SpaceKit";

interface VendorProductUploadFormProps {
  /** Appelé avec le produit renvoyé par le serveur (création ou modification) */
  onProductCreated: (product: any) => void;
  onCancel?: () => void;
  currency?: "FCFA" | "EUR";
  /** Produit existant à modifier (sinon : création) */
  product?: any;
}

const CATEGORIES = [
  "Solaire & Énergie Hybride",
  "Pompage Solaire & Irrigation",
  "Climatisation & Froid Solaire",
  "Éclairage Public & Lampadaires",
  "Vidéosurveillance IA & Alarmes",
  "Domotique & Smart Home IoT",
  "Ordinateurs, Laptops & Stations",
  "Serveurs, Fibre & Baies Réseau",
  "Téléphonie, Tablettes & Terminaux",
  "Onduleurs Online & Protection",
  "Outillage Pro, Mesure & Testeurs",
  "Câblage, Coffrets DC & Accessoires",
];

const specOf = (p: any, key: string) => (p?.specs && typeof p.specs[key] === "string" ? p.specs[key] : "");

export const VendorProductUploadForm: React.FC<VendorProductUploadFormProps> = ({
  onProductCreated,
  onCancel,
  currency = "FCFA",
  product,
}) => {
  const editing = !!product?.id;
  const initialMedia = productMedia(product) || "";

  const [mediaType, setMediaType] = useState<"image" | "video">(product?.mediaType === "video" ? "video" : "image");
  const [mainMediaUrl, setMainMediaUrl] = useState(initialMedia);
  const [gallery, setGallery] = useState<string[]>(
    Array.isArray(product?.galleryImages) ? product.galleryImages.slice(0, 3) : [],
  );
  const [title, setTitle] = useState<string>(product?.name || product?.title || "");
  const [category, setCategory] = useState<string>(product?.category || CATEGORIES[0]);
  const [brand, setBrand] = useState<string>(product?.brand || "");
  const [price, setPrice] = useState<string>(product ? String(productPrice(product) || "") : "");
  const [stock, setStock] = useState<string>(product ? String(product.stock ?? 0) : "1");
  const [description, setDescription] = useState<string>(product?.description || "");
  const [warranty, setWarranty] = useState<string>(specOf(product, "Garantie"));
  const [delivery, setDelivery] = useState<string>(specOf(product, "Livraison"));

  const [status, setStatus] = useState<"PUBLIE" | "BROUILLON">(
    product?.status === "BROUILLON" ? "BROUILLON" : "PUBLIE",
  );
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(
    editing ? vendorProductUpdateSchema : vendorProductCreateSchema,
  );
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [publish, setPublish] = useState<{ open: boolean; status: PublishStatus; error?: string }>({
    open: false,
    status: "publishing",
  });

  const categoryOptions = (CATEGORIES.includes(category) ? CATEGORIES : [category, ...CATEGORIES]).map((c) => ({
    value: c,
    label: c,
  }));

  const reset = () => {
    setMainMediaUrl("");
    setGallery([]);
    setTitle("");
    setBrand("");
    setPrice("");
    setStock("1");
    setDescription("");
    setWarranty("");
    setDelivery("");
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError("");

    const specs: Record<string, string> = { ...(product?.specs || {}) };
    if (warranty.trim()) specs.Garantie = warranty.trim();
    else delete specs.Garantie;
    if (delivery.trim()) specs.Livraison = delivery.trim();
    else delete specs.Livraison;

    const values = {
      name: title,
      category,
      brand: brand.trim() || undefined,
      priceFCFA: price,
      stock,
      mainMediaUrl: mainMediaUrl || (editing ? undefined : ""),
      mediaType,
      galleryImages: gallery.filter(Boolean).slice(0, 3),
      ...(mediaType === "video" && mainMediaUrl ? { videoUrl: mainMediaUrl } : {}),
      description: description.trim() || undefined,
      specs,
      ...(product?.status === "SUSPENDU" ? {} : { status }),
    };

    await submit(values, async (payload) => {
      setSaving(true);
      if (!editing) setPublish({ open: true, status: "publishing" });
      const body = payload as ProductInputDTO;
      const r = editing ? await vendorApi.updateProduct(product.id, body) : await vendorApi.createProduct(body);
      setSaving(false);
      if (!r.ok || !r.data?.product) {
        setServerErrors((r.data as any)?.fieldErrors);
        if (editing) setFormError(r.error || "La modification n'a pas pu être enregistrée.");
        else setPublish({ open: true, status: "error", error: r.error || undefined });
        return;
      }
      onProductCreated(r.data.product);
      if (!editing) setPublish({ open: true, status: "success" });
    });
  };

  const previewPrice = Number(price) || 0;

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

          <FormSection
            step={2}
            title="Photos & vidéo"
            description="Un média principal obligatoire, puis jusqu'à 3 photos complémentaires."
            aside={
              <Chips
                items={[
                  { id: "image", label: "Photo", icon: <ImageIcon className="h-4 w-4" /> },
                  { id: "video", label: "Vidéo", icon: <Video className="h-4 w-4" /> },
                ]}
                value={mediaType}
                onChange={(v) => setMediaType(v as "image" | "video")}
              />
            }
          >
            <CloudinaryDropzone
              id="vendor-main-media-dropzone"
              value={mainMediaUrl}
              onChange={(url) => setMainMediaUrl(url)}
              folder="sen_aura_vendor_products"
              acceptedTypes={mediaType}
              maxSizeMB={mediaType === "video" ? 50 : 10}
              label={
                mediaType === "video"
                  ? "Glissez-déposez la vidéo de démonstration"
                  : "Glissez-déposez la photo principale"
              }
            />
            {errors.mainMediaUrl && <p className="mt-2 text-[12.5px] text-danger-500">{errors.mainMediaUrl}</p>}
            {Object.entries(errors).find(([k, m]) => k.startsWith("galleryImages") && m) && (
              <p className="mt-2 text-[12.5px] text-danger-500">
                {Object.entries(errors).find(([k, m]) => k.startsWith("galleryImages") && m)![1]}
              </p>
            )}

            <p className="mb-2 mt-5 text-[13px] font-semibold text-navy-900">
              Photos complémentaires{" "}
              <span className="font-normal text-ink-500">({gallery.filter(Boolean).length}/3)</span>
            </p>
            <div className="grid max-w-md grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <CloudinaryDropzone
                  key={i}
                  id={`vendor-gallery-slot-${i}`}
                  compact
                  value={gallery[i] || ""}
                  onChange={(url) => {
                    const next = [...gallery];
                    if (url) next[i] = url;
                    else next.splice(i, 1);
                    setGallery(next.filter(Boolean));
                  }}
                  folder="sen_aura_vendor_gallery"
                  acceptedTypes="image"
                  maxSizeMB={10}
                  label={`Photo ${i + 1}`}
                />
              ))}
            </div>
          </FormSection>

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
        </div>

        {/* Aperçu de la fiche */}
        <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
          <p className="text-[13px] font-semibold text-ink-600">Aperçu de la fiche boutique</p>
          <Card padding="none" className="overflow-hidden">
            <div className="flex aspect-[4/3] items-center justify-center bg-ink-50">
              {mainMediaUrl ? (
                mediaType === "video" ? (
                  <video src={mainMediaUrl} className="h-full w-full object-cover" controls playsInline />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mainMediaUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                )
              ) : (
                <MediaThumb alt="Aucun média" size={56} />
              )}
            </div>
            {gallery.length > 0 && (
              <div className="flex gap-2 px-4 pt-3">
                {gallery.map((g) => (
                  <MediaThumb key={g} url={g} alt="Photo complémentaire" size={44} />
                ))}
              </div>
            )}
            <div className="space-y-1.5 p-4">
              <p className="text-[12px] font-semibold text-gold-700">{category}</p>
              <p className="text-[15px] font-bold leading-snug text-navy-900">{title || "Nom du produit"}</p>
              {brand && <p className="text-[12.5px] text-ink-600">{brand}</p>}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[17px] font-extrabold text-navy-900">
                  {previewPrice > 0 ? formatCurrency(previewPrice, currency) : "—"}
                </span>
                <Badge tone={Number(stock) > 0 ? "success" : "danger"}>
                  {Number(stock) > 0 ? `${stock} en stock` : "Rupture"}
                </Badge>
              </div>
              {(warranty || delivery) && (
                <p className="text-[12.5px] text-ink-600">
                  {[warranty && `Garantie ${warranty}`, delivery && `Livraison ${delivery}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          </Card>
        </aside>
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
