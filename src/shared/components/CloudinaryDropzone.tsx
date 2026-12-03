/**
 * Zone de dépôt de fichier → Cloudinary (via /api/upload, services/api/cloudinary).
 * Une seule implémentation partagée par les formulaires Vendeur, Formateur et Pro.
 *   - mode complet : grande zone pointillée claire, aperçu, remplacer / retirer
 *   - mode `compact` : vignette carrée (galerie, logo, avatar)
 * Progression réelle remontée par uploadToCloudinary ; erreurs affichées avec « Réessayer ».
 */
import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  RefreshCw,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { uploadToCloudinary, CloudinaryUploadResult } from "@/services/api/cloudinary";
import { Button, Dialog } from "@/shared/ui";

export interface CloudinaryDropzoneProps {
  id?: string;
  value?: string;
  onChange: (url: string, meta?: CloudinaryUploadResult | null) => void;
  folder?: string;
  acceptedTypes?: "all" | "image" | "video" | "document" | "image_or_video";
  maxSizeMB?: number;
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

const ACCEPT: Record<NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif",
  video: "video/mp4,video/webm,video/quicktime",
  document: ".pdf,.doc,.docx,.ppt,.pptx",
  image_or_video: "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime",
  all: "image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx",
};

const HINT: Record<NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>, string> = {
  image: "JPG, PNG ou WEBP",
  video: "MP4, WebM ou MOV",
  document: "PDF, DOC ou PPT",
  image_or_video: "Photo (JPG, PNG, WEBP) ou vidéo (MP4, WebM)",
  all: "Image, vidéo ou document",
};

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
const looksVideo = (url?: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url || "") || (url || "").includes("/video/");
const looksPdf = (url?: string) => /\.pdf(\?|$)/i.test(url || "");

export const CloudinaryDropzone: React.FC<CloudinaryDropzoneProps> = ({
  id,
  value,
  onChange,
  folder = "sen_aura_uploads",
  acceptedTypes = "image_or_video",
  maxSizeMB = 50,
  label,
  subLabel,
  compact = false,
  inline = false,
  className = "",
  showPreview = true,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: string; video: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<CloudinaryUploadResult | null>(null);
  const [zoom, setZoom] = useState(false);

  useEffect(
    () => () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    },
    [localPreview],
  );

  const isVideo = meta?.resource_type === "video" || looksVideo(value);
  const isPdf = meta?.format === "pdf" || looksPdf(value);

  const processFile = async (file: File) => {
    setError(null);
    const sizeMB = file.size / 1024 / 1024;
    if (sizeMB > maxSizeMB) {
      setError(`Fichier trop volumineux (${sizeMB.toFixed(1)} Mo) — limite ${maxSizeMB} Mo.`);
      return;
    }
    const video = file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
    const image = file.type.startsWith("image/");
    const doc = /\.(pdf|docx?|pptx?)$/i.test(file.name);
    if (acceptedTypes === "image" && !image) return setError("Choisissez une image (JPG, PNG ou WEBP).");
    if (acceptedTypes === "video" && !video) return setError("Choisissez une vidéo (MP4, WebM ou MOV).");
    if (acceptedTypes === "document" && !doc) return setError("Choisissez un document (PDF, DOC ou PPT).");
    if (acceptedTypes === "image_or_video" && !image && !video) return setError("Choisissez une photo ou une vidéo.");

    try {
      setLocalPreview(image ? URL.createObjectURL(file) : null);
    } catch {
      setLocalPreview(null);
    }
    setFileInfo({ name: file.name, size: formatSize(file.size), video });
    setUploading(true);
    setProgress(5);
    setStage("Préparation du fichier…");

    const result = await uploadToCloudinary(file, folder, video ? "video" : doc ? "auto" : "image", (p, s) => {
      setProgress(p);
      setStage(s);
    });

    setUploading(false);
    if (result.success && result.secure_url) {
      setMeta(result);
      onChange(result.secure_url, result);
    } else {
      setError(result.message || "Le téléversement a échoué. Vérifiez votre connexion puis réessayez.");
    }
    setLocalPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const clear = () => {
    onChange("", null);
    setMeta(null);
    setFileInfo(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f && !uploading) processFile(f);
    },
  };

  const openPicker = () => !uploading && inputRef.current?.click();
  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT[acceptedTypes]}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) processFile(f);
      }}
    />
  );

  const zoneTone = dragOver
    ? "border-gold-500 bg-gold-50"
    : error
      ? "border-danger-500/50 bg-white"
      : "border-ink-200 bg-ink-50 hover:border-navy-900 hover:bg-white";

  const progressBar = (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-label="Progression du téléversement"
    >
      <div className="h-full rounded-full bg-gold-500 transition-all duration-300" style={{ width: `${progress}%` }} />
    </div>
  );

  const renderMedia = (cls: string, controls = false) =>
    isVideo ? (
      <video
        src={value}
        className={`${cls} bg-navy-950 object-cover`}
        controls={controls}
        playsInline
        muted={!controls}
      />
    ) : isPdf ? (
      <span className={`${cls} flex flex-col items-center justify-center bg-ink-50 text-navy-900`}>
        <FileText className="h-6 w-6" aria-hidden="true" />
        <span className="mt-1 text-[11px] font-semibold">PDF</span>
      </span>
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={value} alt="Aperçu du média" className={`${cls} object-cover`} referrerPolicy="no-referrer" />
    );

  /* ---------- Mode compact (vignette) ---------- */
  if (compact) {
    return (
      <div id={id} className={className}>
        {fileInput}
        {value ? (
          <div className="group relative aspect-square overflow-hidden rounded-2xl border border-ink-100 bg-ink-50">
            {renderMedia("h-full w-full")}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1">
              <button
                type="button"
                onClick={openPicker}
                aria-label="Remplacer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-navy-900 shadow-card hover:bg-ink-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={clear}
                aria-label="Retirer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-danger-500 shadow-card hover:bg-ink-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            {...dropHandlers}
            onClick={openPicker}
            aria-busy={uploading || undefined}
            className={`relative flex w-full items-center justify-center gap-1.5 overflow-hidden border-2 border-dashed p-2 text-center transition-colors ${inline ? "h-12 flex-row rounded-xl" : "aspect-square flex-col rounded-2xl"} ${zoneTone}`}
          >
            {uploading ? (
              <>
                {localPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={localPreview} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
                )}
                <Loader2 className="relative h-5 w-5 animate-spin text-navy-900" aria-hidden="true" />
                <span className="relative text-[11px] font-semibold text-navy-900">{progress}%</span>
                <div className="relative w-4/5">{progressBar}</div>
              </>
            ) : (
              <>
                <Upload className="h-5 w-5 text-ink-500" aria-hidden="true" />
                <span className="text-[12px] font-semibold text-navy-900">{label || "Ajouter"}</span>
              </>
            )}
          </button>
        )}
        {error && (
          <p role="alert" className="mt-1 line-clamp-2 text-[11.5px] font-medium text-danger-500">
            {error}
          </p>
        )}
      </div>
    );
  }

  /* ---------- Mode complet ---------- */
  const Icon =
    acceptedTypes === "video"
      ? Video
      : acceptedTypes === "document"
        ? FileText
        : acceptedTypes === "image"
          ? ImageIcon
          : Upload;

  return (
    <div id={id} className={`space-y-3 ${className}`}>
      {fileInput}

      {!value ? (
        <button
          type="button"
          {...dropHandlers}
          onClick={openPicker}
          aria-busy={uploading || undefined}
          className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${zoneTone}`}
        >
          {uploading ? (
            <div className="flex w-full max-w-md items-center gap-4 text-left">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-white">
                {localPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={localPreview} alt="" className="h-full w-full object-cover" />
                ) : fileInfo?.video ? (
                  <Video className="h-6 w-6 text-navy-900" aria-hidden="true" />
                ) : (
                  <ImageIcon className="h-6 w-6 text-navy-900" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1 space-y-1.5">
                <span className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="truncate font-semibold text-navy-900">{fileInfo?.name}</span>
                  <span className="shrink-0 font-semibold text-navy-900">{progress}%</span>
                </span>
                {progressBar}
                <span className="block truncate text-[12px] text-ink-600">
                  {stage} {fileInfo ? `· ${fileInfo.size}` : ""}
                </span>
              </span>
            </div>
          ) : (
            <>
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-full ${dragOver ? "bg-gold-500 text-navy-950" : "bg-white text-navy-950 shadow-card"}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-3 text-[14.5px] font-semibold text-navy-900">
                {dragOver ? "Relâchez pour téléverser" : label || "Glissez-déposez votre fichier ici"}
              </span>
              <span className="mt-1 text-[12.5px] text-ink-600">
                ou{" "}
                <span className="font-semibold text-gold-700 underline underline-offset-2">parcourez vos fichiers</span>{" "}
                — {subLabel || `${HINT[acceptedTypes]}, ${maxSizeMB} Mo max`}
              </span>
            </>
          )}
        </button>
      ) : (
        <div className="flex flex-col gap-4 rounded-2xl border border-ink-100 bg-white p-3 sm:flex-row sm:items-center">
          {showPreview && (
            <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-ink-50 sm:h-28 sm:w-44">
              {renderMedia("h-full w-full", isVideo)}
              {!isVideo && !isPdf && (
                <button
                  type="button"
                  onClick={() => setZoom(true)}
                  aria-label="Agrandir l'aperçu"
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-navy-900 shadow-card hover:bg-ink-100"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-navy-900">
              {isVideo ? "Vidéo prête" : isPdf ? "Document prêt" : "Image prête"}
            </p>
            <p className="truncate text-[12.5px] text-ink-600">
              {meta?.original_filename || fileInfo?.name || value.split("/").pop()}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={openPicker}
                loading={uploading}
              >
                Remplacer
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={clear}
                className="text-danger-500"
              >
                Retirer
              </Button>
            </div>
            {uploading && <div className="mt-3">{progressBar}</div>}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-danger-500/30 bg-danger-500/5 px-4 py-3 text-[13px] text-danger-500"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 font-medium">{error}</p>
          <button type="button" onClick={openPicker} className="shrink-0 font-semibold underline underline-offset-2">
            Réessayer
          </button>
        </div>
      )}

      <Dialog open={zoom && !!value} onClose={() => setZoom(false)} size="xl" ariaLabel="Aperçu de l'image" bare>
        <div className="flex max-h-[85dvh] items-center justify-center bg-ink-50 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Aperçu agrandi"
            className="max-h-[80dvh] max-w-full rounded-xl object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
      </Dialog>
    </div>
  );
};

export default CloudinaryDropzone;
