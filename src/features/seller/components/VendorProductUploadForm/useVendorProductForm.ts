/**
 * État et envoi du formulaire produit vendeur.
 *   - création : vendorApi.createProduct (POST /api/vendor/products) ; modification : vendorApi.updateProduct
 *   - validation : schéma partagé (shop.schemas.ts), revalidé par le serveur (400 + fieldErrors)
 *   - aucune donnée inventée : rien n'est « publié » tant que le serveur n'a pas confirmé.
 */
import React, { useState } from "react";
import type { PublishStatus } from "@/shared/components/PublishingProcessModal";
import { vendorApi } from "@/services/api/endpoints/vendor";
import { vendorProductCreateSchema, vendorProductUpdateSchema } from "@/services/api/contract/domains/shop.schemas";
import type { ProductInputDTO } from "@/services/api/contract/domains/shop.types";
import { useValidatedForm } from "@/shared/validation";
import { productMedia, productPrice } from "../../hooks/useVendorSpace";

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

export function useVendorProductForm(product: any, onProductCreated: (product: any) => void) {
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

  return {
    editing,
    mediaType,
    setMediaType,
    mainMediaUrl,
    setMainMediaUrl,
    gallery,
    setGallery,
    title,
    setTitle,
    category,
    setCategory,
    brand,
    setBrand,
    price,
    setPrice,
    stock,
    setStock,
    description,
    setDescription,
    warranty,
    setWarranty,
    delivery,
    setDelivery,
    status,
    setStatus,
    errors,
    clearError,
    formError,
    setFormError,
    saving,
    publish,
    setPublish,
    categoryOptions,
    reset,
    handleSubmit,
    previewPrice,
  };
}

export type VendorProductForm = ReturnType<typeof useVendorProductForm>;
