import React from "react";
import { FileText } from "lucide-react";
import type { CloudinaryDropzoneProps } from "./types";
import { ACCEPT } from "./helpers";
import { videoPoster } from "@/shared/utils/media";
import type { DropzoneUpload } from "./useDropzoneUpload";

/** Champ fichier masqué, ouvert par la zone de dépôt. */
export const FileInput: React.FC<{
  u: DropzoneUpload;
  acceptedTypes: NonNullable<CloudinaryDropzoneProps["acceptedTypes"]>;
}> = ({ u: { inputRef, processFile }, acceptedTypes }) => (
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

/** Barre de progression du téléversement. */
export const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => (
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

/** Aperçu du média (vidéo, PDF ou image). */
export const renderMedia = (
  value: string | undefined,
  isVideo: boolean,
  isPdf: boolean,
  cls: string,
  controls = false,
) =>
  isVideo ? (
    <video
      src={value}
      poster={videoPoster(value) || undefined}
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
