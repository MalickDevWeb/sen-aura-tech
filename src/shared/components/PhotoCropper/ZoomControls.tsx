import React from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { MAX_ZOOM } from "./constants";

/** Boutons et curseur d'agrandissement. */
export const ZoomControls: React.FC<{ zoom: number; applyZoom: (z: number) => void }> = ({ zoom, applyZoom }) => (
  <div className="flex items-center gap-3">
    <button
      type="button"
      onClick={() => applyZoom(zoom - 0.2)}
      aria-label="Réduire"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-navy-900 hover:bg-ink-50"
    >
      <ZoomOut className="h-4 w-4" />
    </button>
    <input
      type="range"
      min={1}
      max={MAX_ZOOM}
      step={0.01}
      value={zoom}
      onChange={(e) => applyZoom(Number(e.target.value))}
      aria-label="Agrandissement"
      className="h-2 flex-1 cursor-pointer accent-gold-500"
    />
    <button
      type="button"
      onClick={() => applyZoom(zoom + 0.2)}
      aria-label="Agrandir"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-navy-900 hover:bg-ink-50"
    >
      <ZoomIn className="h-4 w-4" />
    </button>
  </div>
);
