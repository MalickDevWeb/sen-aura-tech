"use client";

import React, { useEffect, useRef, useState } from "react";

interface Props {
  src: string;
  title: string;
}

export const ProtectedPdfViewer: React.FC<Props> = ({ src, title }) => {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        const response = await fetch(src, { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("Document indisponible.");
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await response.arrayBuffer()) }).promise;
        const container = pagesRef.current;
        if (!container) return;
        container.replaceChildren();
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNumber);
          const baseViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(1.45, (container.clientWidth || 900) / baseViewport.width);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.setAttribute("aria-label", `Page ${pageNumber} sur ${pdf.numPages}`);
          canvas.style.maxWidth = "100%";
          canvas.style.height = "auto";
          canvas.style.display = "block";
          canvas.style.margin = "0 auto";
          const context = canvas.getContext("2d");
          if (!context) continue;
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          container.appendChild(canvas);
          await page.render({ canvas, canvasContext: context, viewport }).promise;
        }
        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setError("Impossible d’afficher une prévisualisation sécurisée.");
          setLoading(false);
        }
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    const prevent = (event: Event) => event.preventDefault();
    const preventKeys = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && ["p", "s"].includes(event.key.toLowerCase())) event.preventDefault();
    };
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("keydown", preventKeys);
    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("keydown", preventKeys);
    };
  }, []);

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      onContextMenu={(event) => event.preventDefault()}
    >
      {loading && <p className="py-16 text-center text-sm text-ink-600">Chargement sécurisé…</p>}
      {error && (
        <p role="alert" className="py-16 text-center text-sm text-red-600">
          {error}
        </p>
      )}
      <div ref={pagesRef} className="space-y-3 p-2 sm:p-4" aria-label={`Prévisualisation protégée : ${title}`} />
    </div>
  );
};
