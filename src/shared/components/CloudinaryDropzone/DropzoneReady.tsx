import React from "react";
import { AlertTriangle, Maximize2, RefreshCw, Trash2 } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";
import type { DropzoneUpload } from "./useDropzoneUpload";
import { ProgressBar, renderMedia } from "./parts";

/** Mode complet, fichier en place : aperçu, remplacer / retirer. */
export const DropzoneReady: React.FC<{ u: DropzoneUpload; value: string; showPreview: boolean }> = ({
  u,
  value,
  showPreview,
}) => {
  const { uploading, progress, fileInfo, meta, setZoom, isVideo, isPdf, clear, openPicker } = u;
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-ink-100 bg-white p-3 sm:flex-row sm:items-center">
      {showPreview && (
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-ink-50 sm:h-28 sm:w-44">
          {renderMedia(value, isVideo, isPdf, "h-full w-full", isVideo)}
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
        {uploading && (
          <div className="mt-3">
            <ProgressBar progress={progress} />
          </div>
        )}
      </div>
    </div>
  );
};

/** Erreur de téléversement avec « Réessayer ». */
export const DropzoneError: React.FC<{ error: string; openPicker: () => void }> = ({ error, openPicker }) => (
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
);

/** Aperçu agrandi de l'image. */
export const DropzoneZoom: React.FC<{ u: DropzoneUpload; value?: string }> = ({ u: { zoom, setZoom }, value }) => (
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
);
