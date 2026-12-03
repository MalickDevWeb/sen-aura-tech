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
}: DesktopTableProps<T>) {
  return (
    <div className={`${frameClass} hidden overflow-hidden md:block`} aria-busy={loading || undefined}>
      <div className="no-scrollbar overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13.5px]" aria-label={label}>
          <thead className="bg-ink-50">
            <tr>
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
            {visible.map((row) => (
              <tr
                key={rowKey(row)}
                className={`align-middle transition-colors ${highlight?.(row) ? "bg-gold-50" : "bg-white hover:bg-ink-50"}`}
              >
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
