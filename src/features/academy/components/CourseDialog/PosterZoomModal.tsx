import React from "react";
import { X } from "lucide-react";

export const PosterZoomModal: React.FC<{
  open: boolean;
  src?: string;
  title: string;
  onClose: () => void;
}> = ({ open, src, title, onClose }) => {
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={title}
        className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
};
