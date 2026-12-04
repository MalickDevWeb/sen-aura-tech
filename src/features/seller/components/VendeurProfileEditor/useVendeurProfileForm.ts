/**
 * État, chargement et enregistrement de la fiche boutique : vendorApi.getProfile / saveProfile (GET / POST /api/vendor/profile).
 * Validation : vendorProfileSchema (shop.schemas.ts), revalidé par le serveur (400 + fieldErrors).
 */
import React, { useEffect, useState } from "react";
import { getSession } from "@/shared/shell";
import { vendorApi } from "@/services/api/endpoints/vendor";
import { vendorProfileSchema } from "@/services/api/contract/domains/shop.schemas";
import type { VendorShopProfileInputDTO } from "@/services/api/contract/domains/shop.types";
import { useValidatedForm } from "@/shared/validation";

export const VENDEUR_CATEGORIES = [
  "Kits Solaires & Onduleurs Hybrides",
  "Équipements Fibre Optique & Télécoms",
  "Caméras CCTV & Sécurité Électronique",
  "Matériel Informatique & Réseau",
  "Outillage Spécialisé & Mesure",
  "Batteries Lithium LiFePO4 & Stockage",
];

const nationalPhone = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");
const toList = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.map(String).filter(Boolean)
    : typeof v === "string"
      ? v
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

export function useVendeurProfileForm(onSaved?: () => void) {
  const user = getSession().user;
  const [loading, setLoading] = useState(true);
  const [shopName, setShopName] = useState("");
  const [category, setCategory] = useState(VENDEUR_CATEGORIES[0]);
  const [region, setRegion] = useState(user.region || "Dakar");
  const [phone, setPhone] = useState(nationalPhone(user.phone));
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [guarantees, setGuarantees] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(true);
  const [logo, setLogo] = useState("");
  // Note publique du vendeur (avis des clients), lue seule : 0 et 0 avis tant qu'il n'est pas noté.
  const [publicRating, setPublicRating] = useState<{ rating: number; reviewsCount: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(vendorProfileSchema);

  useEffect(() => {
    let alive = true;
    vendorApi.getProfile().then((r) => {
      if (!alive) return;
      const p = r.ok ? r.data?.profile : null;
      if (p) {
        setShopName(p.shopName || "");
        if (p.category) setCategory(p.category);
        if (p.region) setRegion(p.region);
        if (p.phone) setPhone(nationalPhone(p.phone));
        setAddress(p.address || "");
        setDescription(p.description || "");
        setGuarantees(toList(p.guarantees));
        if (typeof p.isOpen === "boolean") setIsOpen(p.isOpen);
        setLogo(p.logo || "");
        setPublicRating({ rating: p.rating ?? 0, reviewsCount: p.reviewsCount ?? 0 });
      } else if (!r.ok) {
        setNotice({ tone: "error", text: `Impossible de charger votre fiche : ${r.error}` });
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const values = {
      shopName,
      category,
      region,
      address: address.trim() || undefined,
      phone: phone.trim(),
      description: description.trim() || undefined,
      guarantees: guarantees.join("\n") || undefined,
      logo: logo || "",
      isOpen,
    };
    await submit(values, async (data) => {
      setSaving(true);
      const r = await vendorApi.saveProfile(data as VendorShopProfileInputDTO);
      setSaving(false);
      if (!r.ok) {
        setServerErrors((r.data as any)?.fieldErrors);
        setNotice({ tone: "error", text: `Enregistrement impossible : ${r.error}` });
        return;
      }
      setNotice({ tone: "success", text: "Fiche boutique enregistrée." });
      onSaved?.();
    });
  };

  return {
    publicRating,
    loading,
    shopName,
    setShopName,
    category,
    setCategory,
    region,
    setRegion,
    phone,
    setPhone,
    address,
    setAddress,
    description,
    setDescription,
    guarantees,
    setGuarantees,
    isOpen,
    setIsOpen,
    logo,
    setLogo,
    saving,
    notice,
    setNotice,
    errors,
    clearError,
    handleSave,
  };
}
