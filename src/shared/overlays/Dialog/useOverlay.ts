import type React from "react";
import { useEffect, useRef } from "react";

/** Ouverture : bloque le défilement, Échap ferme, focus dans la fenêtre puis restitué. */
export function useOverlay(open: boolean, onClose: () => void, panel: React.RefObject<HTMLElement | null>) {
  // onClose dans une ref : un parent qui recrée sa fonction à chaque rendu ne doit pas
  // relancer l'effet (sinon le focus revient au premier champ pendant la saisie).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key === "Tab" && panel.current) {
        const focusables = panel.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => {
      const p = panel.current;
      const target =
        p?.querySelector<HTMLElement>("[data-autofocus]") ??
        p?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), select, textarea") ??
        p?.querySelector<HTMLElement>("button:not([data-dialog-close])");
      (target ?? p)?.focus();
    });
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, panel]);
}
