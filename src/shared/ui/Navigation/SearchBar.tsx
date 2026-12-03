import React from "react";
import { Search } from "lucide-react";

/* ---------------- SearchBar ---------------- */
interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  /** Libellé du bouton ; sans libellé, bouton loupe or */
  buttonLabel?: string;
  /** Contenu inséré entre le champ et le bouton (ex. sélecteur de ville) */
  extra?: React.ReactNode;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = "Rechercher…",
  buttonLabel,
  extra,
  className = "",
}) => (
  <form
    role="search"
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit?.();
    }}
    className={`flex items-center gap-2 rounded-full border border-ink-200 bg-white p-1.5 pl-4 shadow-card ${className}`}
  >
    <Search className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-9 min-w-0 flex-1 bg-transparent text-[14px] text-navy-900 placeholder:text-ink-400 focus:outline-none"
    />
    {extra}
    {buttonLabel ? (
      <button
        type="submit"
        className="h-9 shrink-0 rounded-full bg-gold-500 px-5 text-[13.5px] font-semibold text-navy-950 hover:bg-gold-400"
      >
        {buttonLabel}
      </button>
    ) : (
      <button
        type="submit"
        aria-label="Rechercher"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950 hover:bg-gold-400"
      >
        <Search className="h-4 w-4" />
      </button>
    )}
  </form>
);
