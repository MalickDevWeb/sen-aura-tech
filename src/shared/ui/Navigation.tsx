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

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className = "",
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={`no-scrollbar flex gap-1 overflow-x-auto border-b border-ink-200 ${className}`}>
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
export function Chips<T extends string>({
  items,
  value,
  onChange,
  className = "",
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={`no-scrollbar flex gap-2 overflow-x-auto pb-1 ${className}`}>
      {items.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={c.id === value}
          onClick={() => onChange(c.id)}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
            c.id === value
              ? "bg-navy-900 text-on-strong"
              : "border border-ink-200 bg-white text-navy-900 hover:bg-ink-100"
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
  /** Icône du titre du groupe */
  icon?: React.ReactNode;
  /** Champ de recherche dans le groupe (par défaut : dès 7 options) */
  searchable?: boolean;
  searchPlaceholder?: string;
}

const VISIBLE_OPTIONS = 6;
const normalize = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Un groupe de filtres : titre, recherche (longues listes), options en pastilles, « Voir plus ». */
const FilterGroupBlock: React.FC<{ g: FilterGroup }> = ({ g }) => {
  const [query, setQuery] = React.useState("");
  const [expanded, setExpanded] = React.useState(false);
  const searchable = g.searchable ?? g.options.length > VISIBLE_OPTIONS;
  const q = normalize(query.trim());
  const matches = q ? g.options.filter((o) => normalize(o.label).includes(q)) : g.options;
  // l'option choisie reste toujours visible, même repliée
  const shown = q || expanded ? matches : matches.filter((o, i) => i < VISIBLE_OPTIONS || o.value === g.value);
  const hidden = matches.length - shown.length;
  const all: FilterOption = { value: "", label: "Tout" };

  return (
    <fieldset className="min-w-0 border-b border-ink-100 pb-4 last:border-b-0 last:pb-0">
      <legend className="mb-2.5 flex w-full items-center gap-2 text-[14.5px] font-bold text-navy-900">
        {g.icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold-50 text-gold-700">{g.icon}</span>
        )}
        <span className="flex-1">{g.title}</span>
        {g.value !== "" && <span className="h-2 w-2 rounded-full bg-gold-500" aria-label="filtre actif" />}
      </legend>

      {searchable && (
        <div className="relative mb-2.5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 40))}
            placeholder={g.searchPlaceholder || `Rechercher (${g.title.toLowerCase()})…`}
            aria-label={g.searchPlaceholder || `Rechercher dans ${g.title}`}
            className="h-10 w-full rounded-xl border border-ink-200 bg-ink-50 pl-9 pr-3 text-[13.5px] text-navy-900 placeholder:text-ink-400 focus:border-gold-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-500/25"
          />
        </div>
      )}

      <ul className="space-y-1">
        {[...(q ? [] : [all]), ...shown].map((o) => {
          const active = g.value === o.value;
          const empty = o.count === 0 && !active;
          return (
            <li key={o.value || "__all"}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => g.onChange(o.value)}
                className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-gold-500 ${
                  active
                    ? "bg-navy-900 font-semibold text-on-strong shadow-card"
                    : empty
                      ? "text-ink-400 hover:bg-ink-50"
                      : "text-navy-900 hover:translate-x-0.5 hover:bg-ink-50"
                }`}
              >
                {o.icon ? (
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? "bg-gold-500 text-navy-950"
                        : empty
                          ? "bg-ink-50 text-ink-400"
                          : "bg-gold-50 text-gold-700 group-hover:bg-gold-100"
                    }`}
                  >
                    {o.icon}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${active ? "border-gold-500" : "border-ink-300 group-hover:border-gold-500"}`}
                  >
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.count !== undefined && (
                  <span
                    className={`min-w-[26px] rounded-full px-2 py-0.5 text-center text-[11.5px] font-bold tabular-nums ${
                      active
                        ? "bg-gold-500 text-navy-950"
                        : empty
                          ? "bg-ink-50 text-ink-400"
                          : "bg-ink-100 text-navy-700"
                    }`}
                  >
                    {o.count}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {q && matches.length === 0 && (
        <p className="px-2.5 py-2 text-[13px] text-ink-500">Aucun résultat pour « {query.trim()} ».</p>
      )}
      {!q && (hidden > 0 || expanded) && matches.length > VISIBLE_OPTIONS && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-1.5 px-2.5 text-[13px] font-semibold text-gold-700 underline-offset-4 hover:underline"
        >
          {expanded ? "Voir moins" : `Voir plus (${hidden})`}
        </button>
      )}
    </fieldset>
  );
};

/** Panneau de filtres latéral (catégories, métier, ville…). Choix unique par groupe. */
export const FilterPanel: React.FC<{ groups: FilterGroup[]; className?: string; footer?: React.ReactNode }> = ({
  groups,
  className = "",
  footer,
}) => (
  <aside className={`${cardClass} space-y-4 p-4 ${className}`} aria-label="Filtres">
    {groups.map((g) => (
      <FilterGroupBlock key={g.id} g={g} />
    ))}
    {footer}
  </aside>
);
