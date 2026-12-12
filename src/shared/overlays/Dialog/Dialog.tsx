import React, { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useOverlay } from "./useOverlay";

type Size = "sm" | "md" | "lg" | "xl";
const WIDTH: Record<Size, string> = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  size?: Size;
  /** Boutons en bas de la fenêtre */
  footer?: React.ReactNode;
  /** Retire le padding (contenu pleine largeur, ex. connexion en 2 volets) */
  bare?: boolean;
  /** Nom accessible quand il n'y a pas de `title` (fenêtres `bare`) */
  ariaLabel?: string;
  /** Id d'un titre interne servant de nom accessible (fenêtres `bare`) */
  labelledBy?: string;
  /** Bouton fermer clair, pour un contenu sur fond marine */
  closeTone?: "default" | "light";
  /** Force le thème de la fenêtre sans modifier celui de l'application. */
  theme?: "app" | "light";
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  description,
  size = "md",
  footer,
  bare,
  ariaLabel,
  labelledBy,
  closeTone = "default",
  theme = "app",
  children,
}) => {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, panel);
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4" data-lenis-prevent>
      <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : labelledBy}
        aria-label={!title && !labelledBy ? ariaLabel : undefined}
        tabIndex={-1}
        data-theme={theme === "light" ? "light" : undefined}
        className={`no-scrollbar relative max-h-[92dvh] w-full overscroll-contain focus:outline-none ${WIDTH[size]} overflow-y-auto rounded-t-3xl bg-white shadow-raised sm:rounded-3xl`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          data-dialog-close
          className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full ${
            closeTone === "light"
              ? "bg-white/15 text-on-strong hover:bg-white/25"
              : "text-ink-500 hover:bg-ink-100 hover:text-navy-900"
          }`}
        >
          <X className="h-5 w-5" />
        </button>
        {bare ? (
          children
        ) : (
          // Téléphone : marge basse + zone de la barre d'accueil de l'iPhone (viewport-fit=cover)
          <div className="px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-7">
            {title && (
              <h2 id={titleId} className="pr-8 text-[19px] font-extrabold text-navy-900">
                {title}
              </h2>
            )}
            {description && <p className="mt-1 text-[14px] text-ink-600">{description}</p>}
            <div className={title || description ? "mt-5" : ""}>{children}</div>
            {/* Téléphone : boutons collés en bas pendant le défilement d'un long contenu */}
            {footer && (
              <div className="sticky bottom-0 z-40 -mx-6 -mb-[calc(1.5rem+env(safe-area-inset-bottom))] mt-6 flex flex-col-reverse gap-2 bg-white px-6 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:mb-0 sm:flex-row sm:justify-end sm:bg-transparent sm:p-0">
                {footer}
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};
