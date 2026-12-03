import React from "react";
import { Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import type { CloudinaryDropzoneProps } from "./types";
import type { DropzoneUpload } from "./useDropzoneUpload";
import { FileInput, ProgressBar, renderMedia } from "./parts";

interface CompactDropzoneProps {
  u: DropzoneUpload;
  id?: string;
  value?: string;
  label?: string;
  inline: boolean;
  className: string;
  zoneTone: string;
  acceptedTypes: NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>;
}

/** Mode compact : vignette carrée (galerie, logo, avatar) ou bouton en ligne. */
export const CompactDropzone: React.FC<CompactDropzoneProps> = ({
  u,
  id,
  value,
  label,
  inline,
  className,
  zoneTone,
  acceptedTypes,
}) => {
  const { uploading, progress, localPreview, error, isVideo, isPdf, clear, dropHandlers, openPicker } = u;
  return (
    <div id={id} className={className}>
      <FileInput u={u} acceptedTypes={acceptedTypes} />
      {value ? (
        <div className="group relative aspect-square overflow-hidden rounded-2xl border border-ink-100 bg-ink-50">
          {renderMedia(value, isVideo, isPdf, "h-full w-full")}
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
              <div className="relative w-4/5">
                <ProgressBar progress={progress} />
              </div>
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
};
