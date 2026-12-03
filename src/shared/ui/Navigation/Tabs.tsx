import React from "react";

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
