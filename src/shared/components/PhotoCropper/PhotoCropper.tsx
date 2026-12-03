/**
 * Recadrage d'une photo avant enregistrement : on la déplace (souris ou doigt), on l'agrandit
 * (curseur, molette, pincement à deux doigts), puis on valide. Le résultat est une image carrée
 * déjà cadrée : la carte, la page publique et les PDF affichent tous exactement le même cadrage.
 */
import React from "react";
import { Check, Move, RotateCcw } from "lucide-react";
import { Button } from "@/shared/ui";
import { FRAME } from "./constants";
import { usePhotoCropper } from "./usePhotoCropper";
import { ZoomControls } from "./ZoomControls";

interface PhotoCropperProps {
  /** Image à recadrer (data URL d'un fichier choisi, ou adresse de la photo actuelle) */
  src: string;
  onCancel: () => void;
  /** Image carrée recadrée (JPEG) */
  onConfirm: (dataUrl: string) => void;
  /** Taille de l'image produite, en pixels */
  outputSize?: number;
  /** Cadre rond (avatar) ou carré arrondi (carte) */
  round?: boolean;
}

export const PhotoCropper: React.FC<PhotoCropperProps> = ({
  src,
  onCancel,
  onConfirm,
  outputSize = 640,
  round = false,
}) => {
  const {
    imgRef,
    frameRef,
    natural,
    setNatural,
    zoom,
    setZoom,
    offset,
    setOffset,
    error,
    setError,
    dispW,
    dispH,
    applyZoom,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onKeyDown,
    confirm,
  } = usePhotoCropper(src, onConfirm, outputSize);

  return (
    <div className="space-y-4">
      <div
        ref={frameRef}
        role="application"
        tabIndex={0}
        aria-label="Zone de recadrage : glissez la photo pour la placer, flèches du clavier pour la déplacer, + et - pour agrandir ou réduire"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className={`relative mx-auto cursor-grab touch-none select-none overflow-hidden bg-ink-100 ring-4 ring-gold-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy-900 active:cursor-grabbing ${
          round ? "rounded-full" : "rounded-3xl"
        }`}
        style={{ width: FRAME, height: FRAME }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- image locale manipulée sur un canvas */}
        <img
          ref={imgRef}
          src={src}
          alt=""
          crossOrigin={src.startsWith("data:") ? undefined : "anonymous"}
          draggable={false}
          onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          onError={() => setError("L'image n'a pas pu être chargée.")}
          className="pointer-events-none absolute max-w-none"
          style={{
            width: dispW,
            height: dispH,
            left: FRAME / 2 - dispW / 2 + offset.x,
            top: FRAME / 2 - dispH / 2 + offset.y,
          }}
        />
        {/* repères de cadrage (tiers) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-40"
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className="border border-white/60" />
          ))}
        </div>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-ink-600">
        <Move className="h-3.5 w-3.5" aria-hidden="true" /> Glissez la photo pour la placer, agrandissez pour cadrer le
        visage.
      </p>

      <ZoomControls zoom={zoom} applyZoom={applyZoom} />

      {error && <p className="text-center text-[13px] text-danger-500">{error}</p>}

      <div className="flex flex-wrap justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={() => {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
          }}
        >
          Recentrer
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Annuler
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Check className="h-4 w-4" />}
            disabled={!natural}
            onClick={confirm}
          >
            Valider le cadrage
          </Button>
        </div>
      </div>
    </div>
  );
};
