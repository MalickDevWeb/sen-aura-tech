import React from "react";
import { cardClass } from "../Card";
import type { DataTableColumn } from "./types";

interface MobileCardsProps<T> {
  label: string;
  visible: T[];
  rowKey: (row: T) => string;
  highlight?: (row: T) => boolean;
  hasActions: boolean;
  renderActions: (row: T, compact: boolean) => React.ReactNode;
  primary: DataTableColumn<T>;
  aside?: DataTableColumn<T>;
  details: DataTableColumn<T>[];
  selectable?: boolean;
  selectedKeys?: Set<string>;
  canSelect?: (row: T) => boolean;
  allVisibleSelected?: boolean;
  onToggleAllVisible?: () => void;
  onToggleRow?: (key: string) => void;
}

/** Mobile : cartes empilées. */
export function MobileCards<T>({
  label,
  visible,
  rowKey,
  highlight,
  hasActions,
  renderActions,
  primary,
  aside,
  details,
  selectable,
  selectedKeys,
  canSelect,
  allVisibleSelected,
  onToggleAllVisible,
  onToggleRow,
}: MobileCardsProps<T>) {
  return (
    <div className="space-y-3 md:hidden">
      {selectable && visible.some((r) => !canSelect || canSelect(r)) && (
        <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-navy-900">
          <input
            type="checkbox"
            checked={!!allVisibleSelected}
            onChange={() => onToggleAllVisible?.()}
            className="h-4 w-4 rounded border-ink-300 accent-navy-900"
          />
          Tout sélectionner sur cette page
        </label>
      )}
      <ul className="space-y-3" aria-label={label}>
        {visible.map((row) => {
          const key = rowKey(row);
          const isSelected = !!selectedKeys?.has(key);
          const rowSelectable = !canSelect || canSelect(row);
          const rowActions = hasActions ? renderActions(row, false) : null;
          return (
            <li
              key={key}
              className={`${cardClass} p-4 ${
                isSelected ? "border-gold-400! bg-gold-50/70!" : highlight?.(row) ? "border-gold-300! bg-gold-50!" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                {selectable && rowSelectable && (
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleRow?.(key)}
                    aria-label="Sélectionner cet élément"
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 accent-navy-900"
                  />
                )}
                <div className="min-w-0 flex-1 text-[14px] text-navy-900">{primary.render(row)}</div>
                {aside && <div className="shrink-0">{aside.render(row)}</div>}
              </div>
              {details.length > 0 && (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-ink-100 pt-3">
                  {details.map((c) => (
                    <div key={c.key} className="min-w-0">
                      <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-500">
                        {c.header}
                      </dt>
                      <dd className="mt-0.5 min-w-0 break-words text-[13.5px] text-navy-900">{c.render(row)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {rowActions && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">{rowActions}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
