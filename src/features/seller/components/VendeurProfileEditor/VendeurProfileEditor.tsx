/**
 * Fiche boutique du vendeur : vendorApi.getProfile / saveProfile (GET / POST /api/vendor/profile).
 * Validation : vendorProfileSchema (shop.schemas.ts), revalidé par le serveur (400 + fieldErrors).
 * Le succès n'est affiché qu'après confirmation du serveur.
 */
import React from "react";
import { Save, ShieldCheck } from "lucide-react";
import { BRAND_CONFIG } from "@/config/constants";
import { categoryOptions, useSystemConfig } from "@/config/system-config";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { CategoryManager } from "@/shared/components/CategoryManager";
import { Badge, Button, Input, PhoneInput, Select, Textarea, Notice } from "@/shared/ui";
import { FormSection, TagListInput, ToggleField } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";
import { useVendeurProfileForm } from "./useVendeurProfileForm";
import { ShopPreview, ShopRating } from "./ShopPreview";

interface VendeurProfileEditorProps {
  currency: "FCFA" | "EUR";
  onSaved?: () => void;
}

export const VendeurProfileEditor: React.FC<VendeurProfileEditorProps> = ({ onSaved }) => {
  const form = useVendeurProfileForm(onSaved);
  const config = useSystemConfig();
  const { loading, shopName, setShopName, category, setCategory, region, setRegion, phone, setPhone } = form;
  const { address, setAddress, description, setDescription, guarantees, setGuarantees, isOpen, setIsOpen } = form;
  const { logo, setLogo, saving, notice, setNotice, errors, clearError, handleSave, publicRating } = form;

  const regions = (BRAND_CONFIG.regions as string[]).map((r) => ({ value: r, label: r }));

  return (
    <form onSubmit={handleSave} className="space-y-5" aria-busy={loading || undefined}>
      <TabHeader
        title="Fiche boutique"
        subtitle="Les informations présentées aux acheteurs sur la boutique SEN AURA TECH."
        actions={
          <span className="flex flex-wrap items-center gap-3">
            {publicRating && <ShopRating {...publicRating} />}
            <Badge tone={isOpen ? "success" : "neutral"}>{isOpen ? "Boutique ouverte" : "Boutique fermée"}</Badge>
          </span>
        }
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
                  options={categoryOptions(config.categories.vendors, category)}
                />
                <div className="sm:col-span-2">
                  <CategoryManager scope="vendors" onCreated={(created) => setCategory(created.label)} />
                </div>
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

        <ShopPreview
          logo={logo}
          shopName={shopName}
          category={category}
          address={address}
          region={region}
          description={description}
          guarantees={guarantees}
          isOpen={isOpen}
          rating={publicRating}
        />
      </div>

      <div className="flex justify-end border-t border-ink-100 pt-5">
        <Button type="submit" loading={saving} disabled={loading} icon={<Save className="h-4 w-4" />}>
          Enregistrer la fiche
        </Button>
      </div>
    </form>
  );
};
