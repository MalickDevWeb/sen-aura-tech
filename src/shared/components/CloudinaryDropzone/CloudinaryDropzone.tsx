/**
 * Zone de dépôt de fichier → Cloudinary (envoi direct signé, services/api/cloudinary).
 * Une seule implémentation partagée par les formulaires Vendeur, Formateur et Pro.
 *   - mode complet : grande zone pointillée claire, aperçu, remplacer / retirer
 *   - mode `compact` : vignette carrée (galerie, logo, avatar)
 * Progression réelle remontée par uploadToCloudinary ; erreurs affichées avec « Réessayer ».
 */
import React from "react";
import type { CloudinaryDropzoneProps } from "./types";
import { useDropzoneUpload } from "./useDropzoneUpload";
import { FileInput } from "./parts";
import { CompactDropzone } from "./CompactDropzone";
import { DropzoneEmpty } from "./DropzoneEmpty";
import { DropzoneError, DropzoneReady, DropzoneZoom } from "./DropzoneReady";

export const CloudinaryDropzone: React.FC<CloudinaryDropzoneProps> = ({
  id,
  value,
  onChange,
  folder = "sen_aura_uploads",
  acceptedTypes = "image_or_video",
  maxSizeMB = 50,
  maxImageSizeMB,
  label,
  subLabel,
  compact = false,
  inline = false,
  className = "",
  showPreview = true,
}) => {
  const u = useDropzoneUpload({ value, onChange, folder, acceptedTypes, maxSizeMB, maxImageSizeMB });
  const { dragOver, error } = u;

  const zoneTone = dragOver
    ? "border-gold-500 bg-gold-50"
    : error
      ? "border-danger-500/50 bg-white"
      : "border-ink-200 bg-ink-50 hover:border-navy-900 hover:bg-white";

  /* ---------- Mode compact (vignette) ---------- */
  if (compact) {
    return (
      <CompactDropzone
        u={u}
        id={id}
        value={value}
        label={label}
        inline={inline}
        className={className}
        zoneTone={zoneTone}
        acceptedTypes={acceptedTypes}
      />
    );
  }

  /* ---------- Mode complet ---------- */
  return (
    <div id={id} className={`space-y-3 ${className}`}>
      <FileInput u={u} acceptedTypes={acceptedTypes} />

      {!value ? (
        <DropzoneEmpty
          u={u}
          label={label}
          subLabel={subLabel}
          zoneTone={zoneTone}
          acceptedTypes={acceptedTypes}
          maxSizeMB={maxSizeMB}
        />
      ) : (
        <DropzoneReady u={u} value={value} showPreview={showPreview} />
      )}

      {error && <DropzoneError error={error} openPicker={u.openPicker} />}

      <DropzoneZoom u={u} value={value} />
    </div>
  );
};

export default CloudinaryDropzone;
