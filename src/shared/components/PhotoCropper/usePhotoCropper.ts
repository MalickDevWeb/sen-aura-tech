import type React from "react";
import { useEffect, useRef, useState } from "react";
import { FRAME, MAX_ZOOM } from "./constants";

/** État du recadrage : position, agrandissement, gestes (souris, doigts, molette, clavier) et export. */
export function usePhotoCropper(src: string, onConfirm: (dataUrl: string) => void, outputSize: number) {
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

  return {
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
  };
}
