import type { CloudinaryUploadResult } from "@/services/api/cloudinary";

export interface CloudinaryDropzoneProps {
  id?: string;
  value?: string;
  onChange: (url: string, meta?: CloudinaryUploadResult | null) => void;
  folder?: string;
  acceptedTypes?: "all" | "image" | "video" | "document" | "image_or_video";
  maxSizeMB?: number;
  /** Limite plus basse pour une photo quand photo et vidéo sont acceptées (ex. 10 Mo, contre 50 Mo pour une vidéo) */
  maxImageSizeMB?: number;
  label?: string;
  subLabel?: string;
  compact?: boolean;
  /** Avec `compact` : bouton en ligne (hauteur d'un champ) au lieu d'une vignette carrée */
  inline?: boolean;
  className?: string;
  showPreview?: boolean;
  /** Conservé pour compatibilité (non utilisé) */
  placeholderPreset?: string;
}
