import { useCallback, useEffect, useMemo, useState } from "react";

/** Gère la sélection multiple d'un tableau (page visible, liste filtrée, nettoyage automatique). */
export function useTableSelection<T>(
  enabled: boolean,
  rows: T[],
  filtered: T[],
  visible: T[],
  rowKey: (row: T) => string,
  canSelect?: (row: T) => boolean,
) {
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());

  const selectableVisible = useMemo(
    () => (enabled ? visible.filter((r) => !canSelect || canSelect(r)) : []),
    [enabled, visible, canSelect],
  );
  const selectableFiltered = useMemo(
    () => (enabled ? filtered.filter((r) => !canSelect || canSelect(r)) : []),
    [enabled, filtered, canSelect],
  );

  useEffect(() => {
    if (!enabled) return;
    const validKeys = new Set(rows.filter((r) => !canSelect || canSelect(r)).map(rowKey));
    setSelectedKeys((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set(Array.from(prev).filter((k) => validKeys.has(k)));
      return next.size === prev.size ? prev : next;
    });
  }, [rows, rowKey, enabled, canSelect]);

  const selectedRows = useMemo(
    () => (enabled ? rows.filter((r) => selectedKeys.has(rowKey(r))) : []),
    [enabled, rows, selectedKeys, rowKey],
  );
  const allVisibleSelected =
    selectableVisible.length > 0 && selectableVisible.every((r) => selectedKeys.has(rowKey(r)));
  const allFilteredSelected =
    selectableFiltered.length > 0 && selectableFiltered.every((r) => selectedKeys.has(rowKey(r)));

  const toggleRow = useCallback(
    (key: string) =>
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }),
    [],
  );

  const toggleAllVisible = useCallback(
    () =>
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        if (allVisibleSelected) selectableVisible.forEach((r) => next.delete(rowKey(r)));
        else selectableVisible.forEach((r) => next.add(rowKey(r)));
        return next;
      }),
    [allVisibleSelected, selectableVisible, rowKey],
  );

  const selectAllFiltered = useCallback(
    () => setSelectedKeys(new Set(selectableFiltered.map(rowKey))),
    [selectableFiltered, rowKey],
  );

  const clearSelection = useCallback(() => setSelectedKeys(new Set()), []);

  return {
    selectedKeys,
    selectedRows,
    selectableFilteredCount: selectableFiltered.length,
    allVisibleSelected,
    allFilteredSelected,
    toggleRow,
    toggleAllVisible,
    selectAllFiltered,
    clearSelection,
  };
}
