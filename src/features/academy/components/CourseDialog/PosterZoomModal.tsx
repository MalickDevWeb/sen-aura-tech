import React, { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export const PosterZoomModal: React.FC<{
  open: boolean;
  images: string[];
  activeIdx: number;
  title: string;
  onChangeIdx: (idx: number) => void;
  onClose: () => void;
}> = ({ open, images, activeIdx, title, onChangeIdx, onClose }) => {
  const total = images.length;
  const src = images[activeIdx];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (total > 1 && e.key === "ArrowLeft") onChangeIdx((activeIdx - 1 + total) % total);
      if (total > 1 && e.key === "ArrowRight") onChangeIdx((activeIdx + 1) % total);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, activeIdx, total, onChangeIdx, onClose]);

  if (!open || !src) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-navy-900 shadow-lg hover:bg-white"
        aria-label="Fermer l'aperçu"
      >
        <X className="h-5 w-5" />
      </button>

      {total > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChangeIdx((activeIdx - 1 + total) % total);
          }}
          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-navy-900 shadow-lg transition hover:bg-white sm:left-6"
          aria-label="Image précédente"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${title} (${activeIdx + 1}/${total})`}
        className="max-h-[88vh] max-w-[88vw] rounded-xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIdx((activeIdx + 1) % total);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-navy-900 shadow-lg transition hover:bg-white sm:right-6"
            aria-label="Image suivante"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3.5 py-1 text-[12.5px] font-semibold text-white">
            {activeIdx + 1} / {total}
          </span>
        </>
      )}
    </div>
  );
};
