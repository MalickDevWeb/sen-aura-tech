import React from "react";
import { CheckCircle2, X } from "lucide-react";

/* ---------------- Confirmation ---------------- */

export const CatalogNotice: React.FC<{
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
}> = ({ title, text, action, onDismiss }) => (
  <div
    role="status"
    className="flex flex-col gap-3 rounded-2xl border border-gold-200 bg-gold-50 p-4 sm:flex-row sm:items-center"
  >
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950">
      <CheckCircle2 className="h-5 w-5" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[14.5px] font-bold text-navy-900">{title}</p>
      {text && <p className="text-[13px] text-ink-700">{text}</p>}
    </div>
    <div className="flex items-center gap-2">
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-gold-100 hover:text-navy-900"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  </div>
);

/** Petit sélecteur sans libellé visible (tri, ville dans la barre de recherche). */
export const InlineSelect: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
  prefix?: string;
  className?: string;
}> = ({ value, onChange, options, label, prefix, className = "" }) => (
  <label
    className={`relative inline-flex h-9 items-center gap-1 rounded-full border border-ink-200 bg-white pl-4 pr-2 text-[13px] text-navy-900 ${className}`}
  >
    {prefix && <span className="hidden whitespace-nowrap text-ink-600 sm:inline">{prefix}</span>}
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="h-full min-w-0 cursor-pointer bg-transparent pr-1 font-semibold focus:outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);
