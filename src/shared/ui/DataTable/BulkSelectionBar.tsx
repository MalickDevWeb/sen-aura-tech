import React from "react";
import { CheckSquare, X } from "lucide-react";
import { Button } from "../Button";
import type { DataTableBulkAction } from "./types";

interface BulkSelectionBarProps<T> {
  selectedRows: T[];
  totalFilteredCount: number;
  allVisibleSelected: boolean;
  allFilteredSelected: boolean;
  onToggleSelectAllVisible: () => void;
  onSelectAllFiltered: () => void;
  onClear: () => void;
  bulkActions: DataTableBulkAction<T>[];
}

/** Barre d'actions groupées affichée dès qu'au moins une ligne est sélectionnée. */
export function BulkSelectionBar<T>({
  selectedRows,
  totalFilteredCount,
  allVisibleSelected,
  allFilteredSelected,
  onToggleSelectAllVisible,
  onSelectAllFiltered,
  onClear,
  bulkActions,
}: BulkSelectionBarProps<T>) {
  if (selectedRows.length === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-300 bg-gold-50 px-4 py-2.5 text-[13.5px] text-navy-900"
      role="region"
      aria-label="Actions groupées sur la sélection"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <CheckSquare className="h-4 w-4 text-gold-700" aria-hidden="true" />
        <span className="font-semibold">
          {selectedRows.length} élément{selectedRows.length > 1 ? "s" : ""} sélectionné
          {selectedRows.length > 1 ? "s" : ""}
        </span>
        {allVisibleSelected && !allFilteredSelected && totalFilteredCount > selectedRows.length && (
          <button
            type="button"
            onClick={onSelectAllFiltered}
            className="text-[12.5px] font-semibold text-navy-900 underline underline-offset-2 hover:text-gold-700"
          >
            Tout sélectionner ({totalFilteredCount})
          </button>
        )}
        <button
          type="button"
          onClick={onToggleSelectAllVisible}
          className="text-[12.5px] font-medium text-ink-600 underline underline-offset-2 hover:text-navy-900 md:hidden"
        >
          {allVisibleSelected ? "Désélectionner la page" : "Sélectionner la page"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {bulkActions.map((action) => {
          const isDisabled = action.disabled?.(selectedRows) ?? false;
          const variant = action.tone === "danger" ? "danger" : action.tone === "primary" ? "primary" : "outline";
          return (
            <Button
              key={action.label}
              size="sm"
              variant={variant}
              icon={action.icon}
              disabled={isDisabled}
              onClick={() => void action.onClick(selectedRows, onClear)}
            >
              {action.label}
            </Button>
          );
        })}
        <Button size="sm" variant="ghost" icon={<X className="h-4 w-4" />} onClick={onClear}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
