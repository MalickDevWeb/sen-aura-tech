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
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cardClass } from "./Card";
import { EmptyState } from "./Data";
import { Chips, SearchBar } from "./Navigation";

/* ---------------- Types ---------------- */
export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  align?: "left" | "right" | "center";
  /** Classes supplémentaires des cellules (bureau), ex. "whitespace-nowrap" */
  className?: string;
  /** Colonne-titre de la carte mobile (une seule ; défaut : la première) */
  primary?: boolean;
  /** Affichée à droite du titre de la carte mobile (ex. statut) */
  aside?: boolean;
  /** Masquée dans la carte mobile */
  hideOnMobile?: boolean;
}

/** Action déclarative : bouton icône sur bureau, bouton libellé sur mobile. */
export interface DataTableAction<T> {
  label: string | ((row: T) => string);
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  /** "primary" = action principale, toujours avec son libellé ; "danger" = suppression */
  tone?: "default" | "primary" | "danger";
  hidden?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
  /** Lien externe (WhatsApp…) : rendu en <a target="_blank"> */
  href?: (row: T) => string;
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  /** Sans `match`, le filtre laisse tout passer (ex. « Tous ») */
  match?: (row: T) => boolean;
}

export interface DataTableEmpty {
  icon?: React.ReactNode;
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
}

export interface DataTableProps<T> {
  rows: T[];
  rowKey: (row: T) => string;
  columns: DataTableColumn<T>[];
  /** Nom accessible du tableau (lu par les lecteurs d'écran) */
  label: string;
  /** Actions de ligne : liste déclarative, ou rendu libre (boutons) */
  actions?: DataTableAction<T>[] | ((row: T) => React.ReactNode);
  /** En-tête de la colonne d'actions (bureau) */
  actionsHeader?: string;
  /** Texte indexé par la recherche ; sans cette prop, pas de champ de recherche */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  /** Recherche contrôlée (optionnelle) */
  search?: string;
  onSearchChange?: (v: string) => void;
  /** Pastilles de filtre (le premier est le filtre par défaut), avec compteurs */
  filters?: DataTableFilter<T>[];
  /** Filtre contrôlé (optionnel) */
  filter?: string;
  onFilterChange?: (id: string) => void;
  /** Boutons à droite de la barre d'outils */
  toolbar?: React.ReactNode;
  /** Nombre de lignes par page ; sans valeur, pas de pagination */
  pageSize?: number;
  loading?: boolean;
  /** État vide : configuration d'EmptyState ou nœud libre */
  empty?: DataTableEmpty | React.ReactNode;
  /** Ligne mise en avant (fond or clair) */
  highlight?: (row: T) => boolean;
  /**
   * "card" (défaut) : le tableau est une carte autonome.
   * "inset" : tableau posé dans une carte existante (bordure sans ombre).
   */
  frame?: "card" | "inset";
}

/* ---------------- Helpers ---------------- */
const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

const isEmptyConfig = (e: unknown): e is DataTableEmpty =>
  !!e && typeof e === "object" && !React.isValidElement(e) && !Array.isArray(e) && "title" in (e as object);

const actionLabel = <T,>(a: DataTableAction<T>, row: T) => (typeof a.label === "function" ? a.label(row) : a.label);

const ACTION_TONE = {
  default: "text-navy-900 hover:bg-ink-100",
  primary: "border border-gold-500 bg-gold-50 text-gold-700 hover:bg-gold-100",
  danger: "text-danger-500 hover:bg-ink-100",
} as const;

function RowActions<T>({ row, actions, compact }: { row: T; actions: DataTableAction<T>[]; compact: boolean }) {
  const visible = actions.filter((a) => !a.hidden?.(row));
  if (!visible.length) return null;
  return (
    <div className={`flex items-center gap-1 ${compact ? "flex-nowrap justify-end" : "flex-wrap"}`}>
      {visible.map((a, i) => {
        const label = actionLabel(a, row);
        const tone = a.tone ?? "default";
        const withText = !compact || tone === "primary" || !a.icon;
        const cls = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40 ${
          withText ? "px-3" : "w-9"
        } ${ACTION_TONE[tone]}`;
        const body = (
          <>
            {a.icon}
            {withText ? <span>{label}</span> : <span className="sr-only">{label}</span>}
          </>
        );
        if (a.href) {
          return (
            <a
              key={i}
              href={a.href(row)}
              target="_blank"
              rel="noopener noreferrer"
              className={cls}
              title={label}
              onClick={() => a.onClick(row)}
            >
              {body}
            </a>
          );
        }
        return (
          <button
            key={i}
            type="button"
            className={cls}
            title={label}
            disabled={a.disabled?.(row)}
            onClick={() => a.onClick(row)}
          >
            {body}
          </button>
        );
      })}
    </div>
  );
}

/** Colonne d'actions toujours visible à droite quand le tableau défile horizontalement (écrans moyens). */
const STICKY_ACTIONS = "sticky right-0 z-[1] shadow-[-10px_0_12px_-12px_rgba(8,40,80,0.35)]";

const pagerBtn =
  "flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 bg-white text-navy-900 transition-colors hover:bg-ink-100 disabled:pointer-events-none disabled:opacity-40";

/* ---------------- DataTable ---------------- */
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

  const primary = columns.find((c) => c.primary) ?? columns[0];
  const aside = columns.find((c) => c.aside && c !== primary);
  const details = columns.filter((c) => c !== primary && c !== aside && !c.hideOnMobile);

  const renderActions = (row: T, compact: boolean) =>
    typeof actions === "function" ? (
      actions(row)
    ) : actions?.length ? (
      <RowActions row={row} actions={actions} compact={compact} />
    ) : null;
  const hasActions = typeof actions === "function" || !!actions?.length;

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
        {/* Bureau : tableau */}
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

        {/* Mobile : cartes empilées */}
        <ul className="space-y-3 md:hidden" aria-label={label}>
          {visible.map((row) => {
            const rowActions = hasActions ? renderActions(row, false) : null;
            return (
              <li
                key={rowKey(row)}
                className={`${cardClass} p-4 ${highlight?.(row) ? "border-gold-300! bg-gold-50!" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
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
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
                    {rowActions}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {pageCount > 1 && (
          <nav
            className="flex items-center justify-between gap-3 text-[13px] text-ink-600"
            aria-label={`Pagination — ${label}`}
          >
            <span>
              {current * size + 1}–{Math.min(filtered.length, (current + 1) * size)} sur {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(current - 1)}
                disabled={current === 0}
                aria-label="Page précédente"
                className={pagerBtn}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-semibold text-navy-900">
                {current + 1} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage(current + 1)}
                disabled={current >= pageCount - 1}
                aria-label="Page suivante"
                className={pagerBtn}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </nav>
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
      {body}
    </div>
  );
}

/* ---------------- Cellules ---------------- */
/** Cellule sur deux lignes : intitulé + précision (référence, catégorie…), avec pastille d'icône optionnelle. */
export const CellText: React.FC<{ title: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode }> = ({
  title,
  sub,
  icon,
}) => (
  <span className="flex min-w-0 items-center gap-3">
    {icon && (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
        {icon}
      </span>
    )}
    <span className="min-w-0 md:max-w-[17rem] 2xl:max-w-[26rem]">
      <span
        className="line-clamp-2 font-semibold text-navy-900 md:line-clamp-1"
        title={typeof title === "string" ? title : undefined}
      >
        {title}
      </span>
      {sub && <span className="block truncate text-[12.5px] text-ink-500">{sub}</span>}
    </span>
  </span>
);

/** Texte secondaire d'une cellule (date, référence) : gris, sans retour à la ligne. */
export const CellMuted: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => <span className={`whitespace-nowrap text-ink-600 ${className}`}>{children}</span>;
