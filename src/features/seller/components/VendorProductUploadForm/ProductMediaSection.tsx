/** Étape 2 du formulaire produit : média principal (photo ou vidéo) et 3 photos complémentaires. */
import React from "react";
import { Image as ImageIcon, Video } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Chips } from "@/shared/ui";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import type { VendorProductForm } from "./useVendorProductForm";

export const ProductMediaSection: React.FC<{ form: VendorProductForm }> = ({ form }) => {
  const { mediaType, setMediaType, mainMediaUrl, setMainMediaUrl, gallery, setGallery, errors } = form;
  return (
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
          mediaType === "video" ? "Glissez-déposez la vidéo de démonstration" : "Glissez-déposez la photo principale"
        }
      />
      {errors.mainMediaUrl && <p className="mt-2 text-[12.5px] text-danger-500">{errors.mainMediaUrl}</p>}
      {Object.entries(errors).find(([k, m]) => k.startsWith("galleryImages") && m) && (
        <p className="mt-2 text-[12.5px] text-danger-500">
          {Object.entries(errors).find(([k, m]) => k.startsWith("galleryImages") && m)![1]}
        </p>
      )}

      <p className="mb-2 mt-5 text-[13px] font-semibold text-navy-900">
        Photos complémentaires <span className="font-normal text-ink-500">({gallery.filter(Boolean).length}/3)</span>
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
  );
};
