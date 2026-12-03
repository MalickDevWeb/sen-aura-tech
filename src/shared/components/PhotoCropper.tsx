/**
 * Recadrage d'une photo avant enregistrement : on la déplace (souris ou doigt), on l'agrandit
 * (curseur, molette, pincement à deux doigts), puis on valide. Le résultat est une image carrée
 * déjà cadrée : la carte, la page publique et les PDF affichent tous exactement le même cadrage.
 */
import React, { useEffect, useRef, useState } from "react";
import { Check, Move, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/shared/ui";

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

const FRAME = 260;
const MAX_ZOOM = 4;

export const PhotoCropper: React.FC<PhotoCropperProps> = ({
  src,
  onCancel,
  onConfirm,
  outputSize = 640,
  round = false,
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  const base = natural ? Math.max(FRAME / natural.w, FRAME / natural.h) : 1;
  const dispW = natural ? natural.w * base * zoom : FRAME;
  const dispH = natural ? natural.h * base * zoom : FRAME;

  /** L'image couvre toujours tout le cadre (pas de bande vide). */
  const clamp = (o: { x: number; y: number }, w = dispW, h = dispH) => ({
    x: Math.max(-(w - FRAME) / 2, Math.min((w - FRAME) / 2, o.x)),
    y: Math.max(-(h - FRAME) / 2, Math.min((h - FRAME) / 2, o.y)),
  });

  const applyZoom = (z: number) => {
    const next = Math.max(1, Math.min(MAX_ZOOM, z));
    if (!natural) return setZoom(next);
    const w = natural.w * base * next;
    const h = natural.h * base * next;
    const ratio = next / zoom;
    setZoom(next);
    setOffset((o) => clamp({ x: o.x * ratio, y: o.y * ratio }, w, h));
  };

  // Nouvelle image : cadrage remis à zéro ; si elle est déjà chargée (image locale, cache), ses dimensions sont lues tout de suite.
  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError("");
    const img = imgRef.current;
    setNatural(img?.complete && img.naturalWidth ? { w: img.naturalWidth, h: img.naturalHeight } : null);
  }, [src]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      applyZoom(pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist));
      return;
    }
    setOffset((o) => clamp({ x: o.x + e.clientX - prev.x, y: o.y + e.clientY - prev.y }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  // Molette : agrandir / réduire (écouteur non passif pour ne pas faire défiler la page)
  const frameRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(applyZoom);
  zoomRef.current = applyZoom;
  const currentZoom = useRef(zoom);
  currentZoom.current = zoom;
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomRef.current(currentZoom.current * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 20 : 6;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      setOffset((o) => clamp({ x: o.x + moves[e.key][0], y: o.y + moves[e.key][1] }));
    } else if (e.key === "+" || e.key === "=") applyZoom(zoom + 0.1);
    else if (e.key === "-") applyZoom(zoom - 0.1);
  };

  const confirm = () => {
    const img = imgRef.current;
    if (!img || !natural) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = outputSize;
      canvas.height = outputSize;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      const k = outputSize / FRAME;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outputSize, outputSize);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        img,
        (FRAME / 2 - dispW / 2 + offset.x) * k,
        (FRAME / 2 - dispH / 2 + offset.y) * k,
        dispW * k,
        dispH * k,
      );
      onConfirm(canvas.toDataURL("image/jpeg", 0.9));
    } catch {
      setError("Cette image ne peut pas être recadrée. Importez-la de nouveau depuis votre appareil.");
    }
  };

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
