import React from "react";
import { FileText, Image as ImageIcon, Upload, Video } from "lucide-react";
import type { CloudinaryDropzoneProps } from "./types";
import { HINT } from "./helpers";
import type { DropzoneUpload } from "./useDropzoneUpload";
import { ProgressBar } from "./parts";

interface DropzoneEmptyProps {
  u: DropzoneUpload;
  label?: string;
  subLabel?: string;
  zoneTone: string;
  acceptedTypes: NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>;
  maxSizeMB: number;
}

/** Mode complet, sans fichier : grande zone pointillée (ou progression du téléversement). */
export const DropzoneEmpty: React.FC<DropzoneEmptyProps> = ({
  u,
  label,
  subLabel,
  zoneTone,
  acceptedTypes,
  maxSizeMB,
}) => {
  const { dragOver, uploading, progress, stage, localPreview, fileInfo, dropHandlers, openPicker } = u;
  const Icon =
    acceptedTypes === "video"
      ? Video
      : acceptedTypes === "document"
        ? FileText
        : acceptedTypes === "image"
          ? ImageIcon
          : Upload;

  return (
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
            <ProgressBar progress={progress} />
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
            ou <span className="font-semibold text-gold-700 underline underline-offset-2">parcourez vos fichiers</span>{" "}
            — {subLabel || `${HINT[acceptedTypes]}, ${maxSizeMB} Mo max`}
          </span>
        </>
      )}
    </button>
  );
};
