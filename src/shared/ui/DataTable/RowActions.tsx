import type { DataTableAction } from "./types";
import { ACTION_TONE, actionLabel } from "./helpers";

/** Bouton avec libellé (action principale, ou action sans icône) : sinon simple icône sur bureau. */
const hasText = <T,>(a: DataTableAction<T>, compact: boolean) => !compact || a.tone === "primary" || !a.icon;

/**
 * Bureau (`compact`) : chaque action garde sa place sur toutes les lignes, pour que les icônes s'alignent en
 * colonnes. Les boutons avec libellé passent en tête (largeur minimale commune), les icônes suivent ; une action
 * masquée sur une ligne laisse un emplacement vide de même taille. `slots` = actions présentes sur au moins une
 * ligne de la page (une action absente partout ne réserve pas de place).
 * Mobile : seules les actions visibles, avec leur libellé.
 */
export function RowActions<T>({
  row,
  actions,
  compact,
  slots = actions,
}: {
  row: T;
  actions: DataTableAction<T>[];
  compact: boolean;
  slots?: DataTableAction<T>[];
}) {
  const list = compact
    ? [...slots.filter((a) => hasText(a, true)), ...slots.filter((a) => !hasText(a, true))]
    : actions.filter((a) => !a.hidden?.(row));
  if (!list.length || list.every((a) => a.hidden?.(row))) return null;
  return (
    <div className={`flex items-center gap-1 ${compact ? "flex-nowrap justify-end" : "flex-wrap"}`}>
      {list.map((a, i) => {
        const withText = hasText(a, compact);
        const size = withText ? `px-3 ${compact ? "min-w-[8.5rem]" : ""}` : "w-9";
        if (a.hidden?.(row)) return <span key={i} aria-hidden="true" className={`h-9 shrink-0 ${size}`} />;
        const label = actionLabel(a, row);
        const cls = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40 ${size} ${ACTION_TONE[a.tone ?? "default"]}`;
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
