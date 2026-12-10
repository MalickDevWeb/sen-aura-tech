/**
 * Tableau de données unique de l'application (admin, espaces client / pro / vendeur / formateur,
 * programme ambassadeurs). Une seule implémentation — on étend par les props :
 *   - à partir de md : tableau dans une carte (en-tête ink-50, lignes séparées par ink-100) ;
 *   - sous md : cartes empilées (colonne `primary` en titre, colonne `aside` à sa droite,
 *     autres colonnes en libellé / valeur, actions en pied de carte) ;
 *   - options : recherche (`searchText`), pastilles de filtre avec compteurs (`filters`),
 *     barre d'outils, actions par ligne (déclaratives ou rendu libre), pagination (`pageSize`),
 *     ligne mise en avant (`highlight`), chargement, état vide.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { cardClass } from "../Card";
import { EmptyState } from "../Data";
import { Chips, SearchBar } from "../Navigation";
import type { DataTableProps } from "./types";
import { isEmptyConfig } from "./helpers";
import { RowActions } from "./RowActions";
import { DesktopTable } from "./DesktopTable";
import { MobileCards } from "./MobileCards";
import { Pager } from "./Pager";
import { BulkSelectionBar } from "./BulkSelectionBar";
import { useTableSelection } from "./useTableSelection";

export function DataTable<T>({
  rows,
  rowKey,
  columns,
  label,
  actions,
  actionsHeader = "Actions",
  searchText,
  searchPlaceholder = "Rechercher…",
  search,
  onSearchChange,
  filters,
  filter,
  onFilterChange,
  toolbar,
  bulkActions,
  canSelect,
  pageSize,
  loading,
  empty,
  highlight,
  frame = "card",
}: DataTableProps<T>) {
  const [localSearch, setLocalSearch] = useState("");
  const [localFilter, setLocalFilter] = useState(filters?.[0]?.id ?? "");
  const [page, setPage] = useState(0);

  const query = (search ?? localSearch).trim().toLowerCase();
  const activeFilter = filter ?? localFilter;
  const setQuery = onSearchChange ?? setLocalSearch;
  const setFilter = onFilterChange ?? setLocalFilter;

  const filtered = useMemo(() => {
    const f = filters?.find((o) => o.id === activeFilter);
    return rows.filter(
      (r) => (!f?.match || f.match(r)) && (!query || !searchText || searchText(r).toLowerCase().includes(query)),
    );
  }, [rows, filters, activeFilter, query, searchText]);

  useEffect(() => setPage(0), [query, activeFilter, rows.length]);

  const size = pageSize && pageSize > 0 ? pageSize : Math.max(1, filtered.length);
  const pageCount = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pageCount - 1);
  const visible = filtered.slice(current * size, current * size + size);
  const selectable = !!bulkActions?.length;
  const sel = useTableSelection(selectable, rows, filtered, visible, rowKey, canSelect);

  const primary = columns.find((c) => c.primary) ?? columns[0];
  const aside = columns.find((c) => c.aside && c !== primary);
  const details = columns.filter((c) => c !== primary && c !== aside && !c.hideOnMobile);

  const slots = Array.isArray(actions) ? actions.filter((a) => visible.some((r) => !a.hidden?.(r))) : undefined;
  const renderActions = (row: T, compact: boolean) =>
    typeof actions === "function" ? (
      actions(row)
    ) : actions?.length ? (
      <RowActions row={row} actions={actions} compact={compact} slots={slots} />
    ) : null;
  // Colonne « Actions » absente quand aucune action n'est visible sur la page (ex. droits d'équipe : allowIf).
  const hasActions = typeof actions === "function" || (!!actions?.length && (!visible.length || !!slots?.length));

  const filterItems = filters?.map((o) => ({
    id: o.id,
    label: (
      <>
        {o.label}
        <span className="rounded-full bg-ink-100 px-1.5 text-[11.5px] font-semibold text-ink-700">
          {o.match ? rows.filter(o.match).length : rows.length}
        </span>
      </>
    ),
  }));

  const narrowed = rows.length > 0 && (!!query || activeFilter !== (filters?.[0]?.id ?? ""));
  const frameClass = frame === "inset" ? "rounded-2xl border border-ink-100 bg-white" : cardClass;

  let body: React.ReactNode;
  if (loading && filtered.length === 0) {
    body = (
      <div
        className={`${frameClass} flex items-center justify-center gap-2 px-6 py-12 text-[14px] text-ink-600`}
        role="status"
      >
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Chargement…
      </div>
    );
  } else if (filtered.length === 0) {
    body = narrowed ? (
      <EmptyState title="Aucun résultat" text="Aucun élément ne correspond à la recherche ou au filtre." />
    ) : isEmptyConfig(empty) ? (
      <EmptyState icon={empty.icon} title={empty.title} text={empty.text} action={empty.action} />
    ) : (
      ((empty as React.ReactNode) ?? <EmptyState title="Aucun élément pour le moment" />)
    );
  } else {
    body = (
      <>
        <DesktopTable
          label={label}
          visible={visible}
          rowKey={rowKey}
          highlight={highlight}
          hasActions={hasActions}
          renderActions={renderActions}
          columns={columns}
          frameClass={frameClass}
          loading={loading}
          actionsHeader={actionsHeader}
          selectable={selectable}
          selectedKeys={sel.selectedKeys}
          canSelect={canSelect}
          allVisibleSelected={sel.allVisibleSelected}
          onToggleAllVisible={sel.toggleAllVisible}
          onToggleRow={sel.toggleRow}
        />

        <MobileCards
          label={label}
          visible={visible}
          rowKey={rowKey}
          highlight={highlight}
          hasActions={hasActions}
          renderActions={renderActions}
          primary={primary}
          aside={aside}
          details={details}
          selectable={selectable}
          selectedKeys={sel.selectedKeys}
          canSelect={canSelect}
          allVisibleSelected={sel.allVisibleSelected}
          onToggleAllVisible={sel.toggleAllVisible}
          onToggleRow={sel.toggleRow}
        />

        {pageCount > 1 && (
          <Pager
            label={label}
            current={current}
            size={size}
            total={filtered.length}
            pageCount={pageCount}
            setPage={setPage}
          />
        )}
      </>
    );
  }

  const hasToolbar = !!searchText || !!toolbar;
  const hasFilters = !!filterItems && filterItems.length > 1;

  return (
    <div className="space-y-4">
      {hasToolbar && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {searchText ? (
            <SearchBar
              value={search ?? localSearch}
              onChange={setQuery}
              placeholder={searchPlaceholder}
              className="w-full sm:max-w-sm"
            />
          ) : (
            <span />
          )}
          {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
        </div>
      )}
      {hasFilters && <Chips items={filterItems!} value={activeFilter} onChange={setFilter} />}
      {selectable && (
        <BulkSelectionBar
          selectedRows={sel.selectedRows}
          totalFilteredCount={sel.selectableFilteredCount}
          allVisibleSelected={sel.allVisibleSelected}
          allFilteredSelected={sel.allFilteredSelected}
          onToggleSelectAllVisible={sel.toggleAllVisible}
          onSelectAllFiltered={sel.selectAllFiltered}
          onClear={sel.clearSelection}
          bulkActions={bulkActions!}
        />
      )}
      {body}
    </div>
  );
}
