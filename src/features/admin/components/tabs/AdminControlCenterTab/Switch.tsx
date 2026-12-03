import React from "react";

/** Interrupteur accessible (role="switch"). */
export const Switch: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:opacity-50 ${checked ? "bg-success-500" : "bg-ink-300"}`}
  >
    <span
      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-card transition-all ${checked ? "left-6" : "left-1"}`}
    />
  </button>
);
