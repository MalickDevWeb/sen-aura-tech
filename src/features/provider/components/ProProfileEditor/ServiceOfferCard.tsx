import React, { useState } from "react";
import { Archive, Trash2, Upload, X } from "lucide-react";
import type { ServiceOfferDTO } from "@/services/api/contract/types";
import { WORKSPACE_LIMITS } from "@/services/api/contract/domains/workspace";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { Button, Input, Select, Textarea } from "@/shared/ui";

const PRICING_OPTIONS = [
  { value: "HOURLY", label: "À l'heure" },
  { value: "FIXED", label: "Forfait" },
  { value: "FROM", label: "À partir de" },
  { value: "QUOTE", label: "Sur devis" },
];

type Props = {
  offer: ServiceOfferDTO;
  onChange: React.Dispatch<React.SetStateAction<ServiceOfferDTO[]>>;
};

export const ServiceOfferCard: React.FC<Props> = ({ offer, onChange }) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const update = (patch: Partial<ServiceOfferDTO>) =>
    onChange((current) => current.map((item) => (item.id === offer.id ? { ...item, ...patch } : item)));

  const upload = async (kind: "image" | "video", file?: File) => {
    if (!file) return;
    const media = kind === "image" ? offer.photos : offer.videos;
    if (media.length >= (kind === "image" ? WORKSPACE_LIMITS.maxServiceOfferPhotos : 1)) {
      setError(kind === "image" ? "5 photos maximum par prestation." : "1 vidéo maximum par prestation.");
      return;
    }
    setUploading(true);
    setError(null);
    const result = await uploadToCloudinary(file, "sen_aura_pro_portfolio", kind);
    setUploading(false);
    if (!result.success || !result.secure_url) {
      setError(result.message || "Le média n'a pas pu être téléversé.");
      return;
    }
    onChange((current) =>
      current.map((item) =>
        item.id === offer.id
          ? kind === "image"
            ? { ...item, photos: [...item.photos, result.secure_url] }
            : { ...item, videos: [result.secure_url] }
          : item,
      ),
    );
  };

  return (
    <article className="space-y-3 rounded-xl border border-ink-100 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-navy-900">
          {offer.title || "Nouvelle prestation"}
          {offer.isArchived && <span className="ml-2 text-xs text-ink-500">Archivée</span>}
        </p>
        <div className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            icon={<Archive className="h-4 w-4" />}
            onClick={() => update({ isArchived: !offer.isArchived })}
          >
            {offer.isArchived ? "Désarchiver" : "Archiver"}
          </Button>
          {offer.isArchived && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon={<Trash2 className="h-4 w-4" />}
              aria-label={`Supprimer définitivement ${offer.title || "cette prestation"}`}
              onClick={() => onChange((current) => current.filter((item) => item.id !== offer.id))}
            >
              Supprimer
            </Button>
          )}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Nom de la prestation"
          maxLength={120}
          value={offer.title}
          onChange={(event) => update({ title: event.target.value })}
        />
        <Select
          label="Tarification"
          options={PRICING_OPTIONS}
          value={offer.pricingMode}
          onChange={(event) =>
            update({
              pricingMode: event.target.value as ServiceOfferDTO["pricingMode"],
              ...(event.target.value === "QUOTE" ? { amountFCFA: undefined } : {}),
            })
          }
        />
        {offer.pricingMode !== "QUOTE" && (
          <Input
            label={offer.pricingMode === "HOURLY" ? "Tarif horaire (FCFA)" : "Montant (FCFA)"}
            type="number"
            min={WORKSPACE_LIMITS.minHourlyRateFCFA}
            value={offer.amountFCFA ?? ""}
            onChange={(event) => update({ amountFCFA: event.target.value ? Number(event.target.value) : undefined })}
          />
        )}
        <label className="flex items-center gap-2 text-sm text-navy-900">
          <input
            type="checkbox"
            checked={offer.isActive}
            onChange={(event) => update({ isActive: event.target.checked })}
            className="h-4 w-4 accent-navy-900"
          />
          Visible par les clients
        </label>
      </div>
      <Textarea
        label="Description"
        rows={2}
        maxLength={2000}
        value={offer.description}
        onChange={(event) => update({ description: event.target.value })}
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ink-200 px-3 py-2 text-xs font-semibold">
          <Upload className="h-4 w-4" />
          Ajouter une photo ({offer.photos.length}/{WORKSPACE_LIMITS.maxServiceOfferPhotos})
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => {
              void upload("image", event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ink-200 px-3 py-2 text-xs font-semibold">
          <Upload className="h-4 w-4" />
          Ajouter une vidéo ({offer.videos.length}/1)
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="sr-only"
            disabled={uploading || offer.videos.length >= 1}
            onChange={(event) => {
              void upload("video", event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {uploading && <span className="text-xs text-ink-600">Téléversement…</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {offer.photos.map((url) => (
          <span key={url} className="inline-flex items-center gap-1 rounded bg-ink-50 px-2 py-1 text-xs">
            Photo
            <button
              type="button"
              aria-label="Retirer la photo"
              onClick={() => update({ photos: offer.photos.filter((item) => item !== url) })}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {offer.videos.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded bg-ink-50 px-2 py-1 text-xs">
            Vidéo
            <button type="button" aria-label="Retirer la vidéo" onClick={() => update({ videos: [] })}>
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}
    </article>
  );
};
