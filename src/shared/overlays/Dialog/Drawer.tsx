import React, { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useOverlay } from "./useOverlay";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  side?: "right" | "left";
  size?: "md" | "lg" | "xl";
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const WIDTH = { md: "max-w-md", lg: "max-w-3xl", xl: "max-w-4xl" };

/** Panneau latéral (panier, notifications, filtres mobile…). */
export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  side = "right",
  size = "md",
  footer,
  children,
}) => {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const headerSpacing = size === "md" ? "px-5 py-4" : "min-h-[76px] px-6 py-4 sm:px-7";
  const bodySpacing = size === "md" ? "p-5" : "p-5 sm:p-7";
  const footerSpacing = size === "md" ? "p-5" : "p-5 sm:px-7 sm:py-5";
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
        className={`absolute inset-y-0 ${side === "right" ? "right-0" : "left-0"} flex w-full ${WIDTH[size]} flex-col bg-white shadow-raised focus:outline-none`}
      >
        <div className={`flex items-center justify-between gap-4 border-b border-ink-100 ${headerSpacing}`}>
          <h2 id={titleId} className="min-w-0 flex-1 text-[17px] font-extrabold text-navy-900">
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
        <div className={`no-scrollbar flex-1 overflow-y-auto overscroll-contain ${bodySpacing}`}>{children}</div>
        {footer && <div className={`border-t border-ink-100 bg-white ${footerSpacing}`}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
};
