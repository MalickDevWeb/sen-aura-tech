/** Petit bouton rond à icône (monter, descendre, supprimer). */
import React from "react";

export const IconBtn: React.FC<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}> = ({ label, onClick, disabled, danger, children }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors disabled:opacity-30 ${danger ? "text-danger-500 hover:bg-danger-500/10" : "text-navy-900 hover:bg-ink-100"}`}
  >
    {children}
  </button>
);
