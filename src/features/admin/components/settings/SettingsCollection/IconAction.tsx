/** Bouton rond à icône des actions rapides d'un élément de liste. */
import React from "react";

export const IconAction: React.FC<{
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  danger?: boolean;
}> = ({ label, icon, onClick, disabled, pressed, danger }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={pressed}
    onClick={onClick}
    disabled={disabled}
    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-30 ${
      pressed === true
        ? "bg-gold-100 text-gold-700 hover:bg-gold-200"
        : danger
          ? "text-ink-500 hover:bg-danger-500/10 hover:text-danger-500"
          : "text-ink-500 hover:bg-ink-100 hover:text-navy-900"
    }`}
  >
    {icon}
  </button>
);
