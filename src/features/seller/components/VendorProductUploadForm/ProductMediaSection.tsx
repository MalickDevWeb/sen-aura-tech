/**
 * Étape 2 du formulaire produit : la couverture (photo ou vidéo, reconnue d'après le fichier), 3 photos
 * complémentaires dont chacune peut devenir la couverture, et la vidéo gardée à part quand une photo la remplace
 * en couverture (comme la miniature d'une vidéo YouTube).
 */
import React from "react";
import { Star, Trash2 } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Button } from "@/shared/ui";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import { MediaThumb } from "@/shared/components/workspace/MediaThumb";
import type { VendorProductForm } from "./useVendorProductForm";
import { GALLERY_MAX } from "./useProductMedia";

export const ProductMediaSection: React.FC<{ form: VendorProductForm }> = ({ form }) => {
  const { mediaType, mainMediaUrl, setMainMediaUrl, gallery, setGallery, video, setVideo, errors } = form;
  const galleryError = Object.entries(errors).find(([k, m]) => k.startsWith("galleryImages") && m)?.[1];
  return (
    <FormSection
      step={2}
      title="Photos & vidéo"
      description="La couverture (photo ou vidéo) s'affiche dans la boutique ; ajoutez jusqu'à 3 photos complémentaires."
    >
      <p className="mb-2 text-[13px] font-semibold text-navy-900">
        Couverture{" "}
        <span className="font-normal text-ink-500">
          {mediaType === "video" && mainMediaUrl ? "— vidéo : sa miniature est créée automatiquement" : ""}
        </span>
      </p>
      <CloudinaryDropzone
        id="vendor-main-media-dropzone"
        value={mainMediaUrl}
        onChange={(url) => setMainMediaUrl(url)}
        folder="sen_aura_vendor_products"
        acceptedTypes="image_or_video"
        maxSizeMB={50}
        maxImageSizeMB={10}
        label="Glissez-déposez une photo ou une vidéo"
        subLabel="Photo JPG, PNG ou WEBP (10 Mo max) ou vidéo MP4, WebM ou MOV (50 Mo max)"
      />
      {errors.mainMediaUrl && <p className="mt-2 text-[12.5px] text-danger-500">{errors.mainMediaUrl}</p>}
      {galleryError && <p className="mt-2 text-[12.5px] text-danger-500">{galleryError}</p>}

      {video && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3">
          <MediaThumb url={video} type="video" alt="Vidéo du produit" size={56} />
          <div className="min-w-[10rem] flex-1">
            <p className="text-[13.5px] font-semibold text-navy-900">Vidéo du produit</p>
            <p className="text-[12px] text-ink-600">Visible sur la fiche, après la photo de couverture.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={form.videoAsCover} disabled={!form.canVideoBeCover}>
              En couverture
            </Button>
            <Button size="icon" variant="ghost" aria-label="Retirer la vidéo" onClick={() => setVideo("")}>
              <Trash2 className="h-4 w-4 text-danger-500" />
            </Button>
          </div>
        </div>
      )}

      <p className="mb-2 mt-5 text-[13px] font-semibold text-navy-900">
        Photos complémentaires{" "}
        <span className="font-normal text-ink-500">
          ({gallery.filter(Boolean).length}/{GALLERY_MAX}) — ★ pour la mettre en couverture
        </span>
      </p>
      <div className="grid max-w-md grid-cols-3 gap-3">
        {Array.from({ length: GALLERY_MAX }, (_, i) => (
          <div key={i} className="relative">
            <CloudinaryDropzone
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
            {gallery[i] && (
              <button
                type="button"
                onClick={() => form.makeCover(i)}
                aria-label={`Mettre la photo ${i + 1} en couverture`}
                title="Mettre en couverture"
                className="absolute left-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-gold-600 shadow-card hover:bg-gold-50"
              >
                <Star className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </FormSection>
  );
};
