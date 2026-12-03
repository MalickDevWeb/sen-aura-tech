/** Réalisations : spécialités et emplacement de média (photo / vidéo). */
import React from "react";
import Image from "next/image";
import { ImagePlus, Video, Loader2, X, Sun, Zap, Shield, Server, Snowflake, Cpu } from "lucide-react";

export const SPECIALTIES = [
  { name: "Installation Solaire & Onduleurs", icon: Sun },
  { name: "Pompage Solaire & Forages", icon: Zap },
  { name: "Vidéosurveillance & Alarmes", icon: Shield },
  { name: "Câblage Réseaux & Fibre Optique", icon: Server },
  { name: "Climatisation & Froid Industriel", icon: Snowflake },
  { name: "Domotique & Électricité Bâtiment", icon: Cpu },
];

/** Emplacement de téléversement (média principal ou photo de galerie). */
export const MediaSlot: React.FC<{
  url: string;
  type: "image" | "video";
  uploading: boolean;
  label: string;
  accept: string;
  large?: boolean;
  /** Nom du champ (focus sur le premier champ en erreur). */
  name?: string;
  onFile: (file: File) => void;
  onClear: () => void;
}> = ({ url, type, uploading, label, accept, large, name, onFile, onClear }) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-dashed border-ink-200 bg-ink-50 ${large ? "aspect-video" : "aspect-square"}`}
  >
    {url ? (
      <>
        {type === "video" ? (
          <video src={url} controls playsInline className="h-full w-full object-cover" />
        ) : (
          <Image
            src={url}
            alt={label}
            fill
            unoptimized
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
          />
        )}
        <button
          type="button"
          onClick={onClear}
          aria-label={`Retirer : ${label}`}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-600 shadow-card hover:text-danger-500"
        >
          <X className="h-4 w-4" />
        </button>
      </>
    ) : (
      <label
        className={`flex h-full cursor-pointer flex-col items-center justify-center gap-1.5 p-3 text-center text-ink-600 hover:bg-ink-100 ${uploading ? "pointer-events-none" : ""}`}
      >
        {uploading ? (
          <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
        ) : type === "video" ? (
          <Video className="h-6 w-6" aria-hidden="true" />
        ) : (
          <ImagePlus className="h-6 w-6" aria-hidden="true" />
        )}
        <span className="text-[12.5px] font-semibold text-navy-900">{uploading ? "Envoi en cours…" : label}</span>
        <input
          type="file"
          name={name}
          accept={accept}
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </label>
    )}
  </div>
);
