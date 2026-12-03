/**
 * Fiche boutique du vendeur : vendorApi.getProfile / saveProfile (GET / POST /api/vendor/profile).
 * Validation : vendorProfileSchema (shop.schemas.ts), revalidé par le serveur (400 + fieldErrors).
 * Le succès n'est affiché qu'après confirmation du serveur.
 */
import React, { useEffect, useState } from "react";
import { MapPin, Save, ShieldCheck, Store } from "lucide-react";
import { store } from "@/shared/state/store";
import { BRAND_CONFIG } from "@/config/constants";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Badge, Button, Card, Input, PhoneInput, Select, Textarea, Notice } from "@/shared/ui";
import { vendorApi } from "@/services/api/endpoints/vendor";
import { vendorProfileSchema } from "@/services/api/contract/domains/shop.schemas";
import type { VendorShopProfileInputDTO } from "@/services/api/contract/domains/shop.types";
import { useValidatedForm } from "@/shared/validation";
import { FormSection, TagListInput, ToggleField } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";

const VENDEUR_CATEGORIES = [
  "Kits Solaires & Onduleurs Hybrides",
  "Équipements Fibre Optique & Télécoms",
  "Caméras CCTV & Sécurité Électronique",
  "Matériel Informatique & Réseau",
  "Outillage Spécialisé & Mesure",
  "Batteries Lithium LiFePO4 & Stockage",
];

interface VendeurProfileEditorProps {
  currency: "FCFA" | "EUR";
  onSaved?: () => void;
}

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

export const VendeurProfileEditor: React.FC<VendeurProfileEditorProps> = ({ onSaved }) => {
  const user = store.currentUser;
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

  const regions = (BRAND_CONFIG.regions as string[]).map((r) => ({ value: r, label: r }));

  return (
    <form onSubmit={handleSave} className="space-y-5" aria-busy={loading || undefined}>
      <TabHeader
        title="Fiche boutique"
        subtitle="Les informations présentées aux acheteurs sur la boutique SEN AURA TECH."
        actions={<Badge tone={isOpen ? "success" : "neutral"}>{isOpen ? "Boutique ouverte" : "Boutique fermée"}</Badge>}
      />

      {notice && (
        <Notice tone={notice.tone} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <FormSection step={1} title="Identité de la boutique">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[112px_1fr]">
              <div>
                <p className="mb-1 text-[13px] font-semibold text-navy-900">Logo</p>
                {errors.logo && <p className="mb-1 text-[12px] text-danger-500">{errors.logo}</p>}
                <CloudinaryDropzone
                  compact
                  value={logo}
                  onChange={(url) => setLogo(url)}
                  folder="sen_aura_boutique_logos"
                  acceptedTypes="image"
                  maxSizeMB={5}
                  label="Logo"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  className="sm:col-span-2"
                  label="Nom de la boutique"
                  name="shopName"
                  required
                  value={shopName}
                  onChange={(e) => {
                    setShopName(e.target.value);
                    clearError("shopName");
                  }}
                  placeholder="Ex. Solaire Pro Dakar"
                  disabled={loading}
                  error={errors.shopName}
                />
                <Select
                  label="Gamme principale"
                  name="category"
                  error={errors.category}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  options={VENDEUR_CATEGORIES.map((c) => ({ value: c, label: c }))}
                />
                <ToggleField
                  label="Statut de la boutique"
                  checked={isOpen}
                  onChange={setIsOpen}
                  onText="Ouverte"
                  offText="Fermée temporairement"
                />
              </div>
            </div>
          </FormSection>

          <FormSection step={2} title="Coordonnées">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Région du dépôt"
                name="region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                options={regions}
                error={errors.region}
              />
              <PhoneInput
                label="WhatsApp commandes"
                name="phone"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                }}
                error={errors.phone}
              />
              <Input
                className="sm:col-span-2"
                label="Adresse du magasin"
                name="address"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  clearError("address");
                }}
                placeholder="Rue, quartier, ville"
                error={errors.address}
              />
            </div>
          </FormSection>

          <FormSection step={3} title="Présentation & engagements">
            <div className="space-y-4">
              <Textarea
                label="Présentation"
                name="description"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearError("description");
                }}
                placeholder="Marques distribuées, savoir-faire, conditions de livraison…"
                error={errors.description}
              />
              <TagListInput
                label="Garanties & engagements clients"
                values={guarantees}
                onChange={setGuarantees}
                placeholder="Ex. Satisfait ou remboursé sous 7 jours"
                icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              {errors.guarantees && <p className="text-[12.5px] text-danger-500">{errors.guarantees}</p>}
            </div>
          </FormSection>
        </div>

        <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
          <p className="text-[13px] font-semibold text-ink-600">Aperçu vu par les acheteurs</p>
          <Card>
            <div className="flex items-start gap-3">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logo}
                  alt={`Logo ${shopName}`}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
                  <Store className="h-6 w-6" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold text-navy-900">{shopName || "Nom de la boutique"}</p>
                <p className="truncate text-[12.5px] font-semibold text-gold-700">{category}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-600">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{[address, region].filter(Boolean).join(", ")}</span>
                </p>
              </div>
            </div>
            {description && <p className="mt-3 line-clamp-3 text-[13.5px] text-ink-700">{description}</p>}
            {guarantees.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {guarantees.map((g) => (
                  <Badge key={g} tone="gold">
                    {g}
                  </Badge>
                ))}
              </div>
            )}
            <div className="mt-4 border-t border-ink-100 pt-3">
              <Badge tone={isOpen ? "success" : "neutral"}>{isOpen ? "Ouverte" : "Fermée"}</Badge>
            </div>
          </Card>
        </aside>
      </div>

      <div className="flex justify-end border-t border-ink-100 pt-5">
        <Button type="submit" loading={saving} disabled={loading} icon={<Save className="h-4 w-4" />}>
          Enregistrer la fiche
        </Button>
      </div>
    </form>
  );
};
