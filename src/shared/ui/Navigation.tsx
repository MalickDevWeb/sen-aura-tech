/**
 * Navigation et filtres réutilisables : Tabs, SearchBar, FilterPanel, Chips.
 */
import React from "react";
import { Search } from "lucide-react";
import { cardClass } from "./Card";

/* ---------------- Tabs ---------------- */
export interface TabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
}

export function Tabs<T extends string>({ items, value, onChange, className = "" }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; className?: string }) {
  return (
    <div role="tablist" className={`flex gap-1 overflow-x-auto border-b border-ink-200 ${className}`}>
      {items.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-[14px] transition-colors ${
              active
                ? "font-semibold text-navy-900 after:absolute after:inset-x-3 after:-bottom-px after:h-[3px] after:rounded-full after:bg-gold-500"
                : "font-medium text-ink-600 hover:text-navy-900"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Chips (filtres rapides) ---------------- */
export function Chips<T extends string>({ items, value, onChange, className = "" }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; className?: string }) {
  return (
    <div className={`flex gap-2 overflow-x-auto pb-1 ${className}`}>
      {items.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === value}
          onClick={() => onChange(c.id)}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
            c.id === value ? "bg-navy-900 text-on-strong" : "border border-ink-200 bg-white text-navy-900 hover:bg-ink-100"
          }`}
        >
          {c.icon}
          {c.label}
        </button>
      ))}
    </div>
  );
}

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

export const SearchBar: React.FC<SearchBarProps> = ({ value, onChange, onSubmit, placeholder = "Rechercher…", buttonLabel, extra, className = "" }) => (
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
      <button type="submit" className="h-9 shrink-0 rounded-full bg-gold-500 px-5 text-[13.5px] font-semibold text-navy-950 hover:bg-gold-400">
        {buttonLabel}
      </button>
    ) : (
      <button type="submit" aria-label="Rechercher" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950 hover:bg-gold-400">
        <Search className="h-4 w-4" />
      </button>
    )}
  </form>
);

/* ---------------- FilterPanel ---------------- */
export interface FilterOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export interface FilterGroup {
  id: string;
  title: string;
  options: FilterOption[];
  /** Valeur sélectionnée ("" = tout) */
  value: string;
  onChange: (value: string) => void;
}

/** Panneau de filtres latéral (catégories, métier, ville…). Choix unique par groupe. */
export const FilterPanel: React.FC<{ groups: FilterGroup[]; className?: string; footer?: React.ReactNode }> = ({ groups, className = "", footer }) => (
  <aside className={`${cardClass} p-4 ${className}`} aria-label="Filtres">
    {groups.map((g) => (
      <fieldset key={g.id} className="mb-4 last:mb-0">
        <legend className="mb-2 text-[14px] font-bold text-navy-900">{g.title}</legend>
        <ul className="space-y-0.5">
          {[{ value: "", label: "Tout" } as FilterOption, ...g.options].map((o) => {
            const active = g.value === o.value;
            return (
              <li key={o.value || "__all"}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => g.onChange(o.value)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] transition-colors ${
                    active ? "bg-navy-50 font-semibold text-navy-900" : "text-ink-700 hover:bg-ink-50"
                  }`}
                >
                  {o.icon && <span className="text-navy-700">{o.icon}</span>}
                  <span className="flex-1">{o.label}</span>
                  {o.count !== undefined && <span className="text-[12px] text-ink-500">{o.count}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>
    ))}
    {footer}
  </aside>
);
