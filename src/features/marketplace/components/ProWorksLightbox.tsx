import React from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface ProWorksLightboxProps {
  photos: string[];
  index: number;
  title: string;
  onChange: (index: number) => void;
  onClose: () => void;
}

export const ProWorksLightbox: React.FC<ProWorksLightboxProps> = ({
  photos,
  index,
  title,
  onChange,
  onClose,
}) => {
  const current = photos[index];
  if (!current) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-black/90 p-4"
    >
      <div className="flex w-full max-w-4xl items-center justify-between text-white">
        <span className="rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold">
          {index + 1} / {photos.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la photo"
          className="rounded-full bg-white/90 p-2 text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Photo précédente"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index - 1 + photos.length) % photos.length);
            }}
            className="absolute left-4 rounded-full bg-white/90 p-2.5 text-slate-900 shadow"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Photo suivante"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index + 1) % photos.length);
            }}
            className="absolute right-4 rounded-full bg-white/90 p-2.5 text-slate-900 shadow"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
      <img
        src={current}
        alt={title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[72vh] max-w-full rounded-xl object-contain shadow-2xl"
      />
      {photos.length > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-w-full gap-2 overflow-x-auto rounded-xl bg-white/10 p-2"
        >
          {photos.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange(i)}
              className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === index ? "border-gold-400" : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <img src={p} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
