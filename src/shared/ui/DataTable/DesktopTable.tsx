import React from "react";
import type { DataTableColumn } from "./types";
import { ALIGN, STICKY_ACTIONS } from "./helpers";

interface DesktopTableProps<T> {
  label: string;
  visible: T[];
  rowKey: (row: T) => string;
  highlight?: (row: T) => boolean;
  hasActions: boolean;
  renderActions: (row: T, compact: boolean) => React.ReactNode;
  columns: DataTableColumn<T>[];
  frameClass: string;
  loading?: boolean;
  actionsHeader: string;
  selectable?: boolean;
  selectedKeys?: Set<string>;
  canSelect?: (row: T) => boolean;
  allVisibleSelected?: boolean;
  onToggleAllVisible?: () => void;
  onToggleRow?: (key: string) => void;
}

/** Bureau : tableau dans une carte. */
export function DesktopTable<T>({
  label,
  visible,
  rowKey,
  highlight,
  hasActions,
  renderActions,
  columns,
  frameClass,
  loading,
  actionsHeader,
  selectable,
  selectedKeys,
  canSelect,
  allVisibleSelected,
  onToggleAllVisible,
  onToggleRow,
}: DesktopTableProps<T>) {
  return (
    <div className={`${frameClass} hidden overflow-hidden md:block`} aria-busy={loading || undefined}>
      <div className="no-scrollbar overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13.5px]" aria-label={label}>
          <thead className="bg-ink-50">
            <tr>
              {selectable && (
                <th scope="col" className="w-10 px-4 py-3 2xl:px-5">
                  <input
                    type="checkbox"
                    checked={!!allVisibleSelected}
                    onChange={() => onToggleAllVisible?.()}
                    aria-label="Tout sélectionner sur cette page"
                    className="h-4 w-4 cursor-pointer rounded border-ink-300 accent-navy-900"
                  />
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-[12px] 2xl:px-5 font-semibold uppercase tracking-[0.04em] text-ink-600 ${ALIGN[c.align ?? "left"]}`}
                >
                  {c.header}
                </th>
              ))}
              {hasActions && (
                <th
                  scope="col"
                  className={`${STICKY_ACTIONS} bg-ink-50 whitespace-nowrap px-4 py-3 text-right text-[12px] 2xl:px-5 font-semibold uppercase tracking-[0.04em] text-ink-600`}
                >
                  {actionsHeader}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {visible.map((row) => {
              const key = rowKey(row);
              const isSelected = !!selectedKeys?.has(key);
              const rowSelectable = !canSelect || canSelect(row);
              return (
                <tr
                  key={key}
                  className={`align-middle transition-colors ${
                    isSelected ? "bg-gold-50/70" : highlight?.(row) ? "bg-gold-50" : "bg-white hover:bg-ink-50"
                  }`}
                >
                  {selectable && (
                    <td className="w-10 px-4 py-3.5 2xl:px-5">
                      {rowSelectable && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleRow?.(key)}
                          aria-label="Sélectionner cette ligne"
                          className="h-4 w-4 cursor-pointer rounded border-ink-300 accent-navy-900"
                        />
                      )}
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-4 py-3.5 text-navy-900 2xl:px-5 ${ALIGN[c.align ?? "left"]} ${c.className ?? ""}`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                  {hasActions && (
                    <td className={`${STICKY_ACTIONS} bg-inherit px-4 py-2.5 2xl:px-5`}>
                      <div className="flex items-center justify-end gap-1.5">{renderActions(row, true)}</div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
