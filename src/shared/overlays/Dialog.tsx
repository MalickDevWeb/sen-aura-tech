/**
 * Système unique de fenêtres : Dialog (modale centrée), Drawer (panneau latéral),
 * ConfirmDialog (confirmation d'action). Les contenus métier (connexion, devis,
 * paiement, réservation…) se placent DANS ces conteneurs — on ne recrée pas de
 * mécanisme d'ouverture/fermeture ailleurs.
 */
import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/shared/ui/Button";

type Size = "sm" | "md" | "lg" | "xl";
const WIDTH: Record<Size, string> = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

/** Ouverture : bloque le défilement, Échap ferme, focus dans la fenêtre puis restitué. */
function useOverlay(open: boolean, onClose: () => void, panel: React.RefObject<HTMLElement | null>) {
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
              <div className="sticky bottom-0 -mx-6 -mb-[calc(1.5rem+env(safe-area-inset-bottom))] mt-6 flex flex-col-reverse gap-2 bg-white px-6 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:mb-0 sm:flex-row sm:justify-end sm:bg-transparent sm:p-0">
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

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  side?: "right" | "left";
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Panneau latéral (panier, notifications, filtres mobile…). */
export const Drawer: React.FC<DrawerProps> = ({ open, onClose, title, side = "right", footer, children }) => {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, panel);
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[90]" data-lenis-prevent>
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`absolute inset-y-0 ${side === "right" ? "right-0" : "left-0"} flex w-full max-w-md flex-col bg-white shadow-raised focus:outline-none`}
      >
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h2 id={titleId} className="text-[17px] font-extrabold text-navy-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer && <div className="border-t border-ink-100 p-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
};

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: React.ReactNode;
  message?: React.ReactNode;
  confirmLabel?: string;
  /** Action destructrice (suppression) : bouton rouge */
  danger?: boolean;
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirmer",
  danger,
  loading,
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    size="sm"
    title={
      <span className="flex items-center gap-2">
        {danger && <AlertTriangle className="h-5 w-5 text-danger-500" aria-hidden="true" />}
        {title}
      </span>
    }
    description={message}
    footer={
      <>
        <Button variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading} data-autofocus>
          {confirmLabel}
        </Button>
      </>
    }
  >
    {null}
  </Dialog>
);
