import type { DataTableAction } from "./types";
import { ACTION_TONE, actionLabel } from "./helpers";

/** Actions déclaratives d'une ligne (boutons ou liens externes). */
export function RowActions<T>({ row, actions, compact }: { row: T; actions: DataTableAction<T>[]; compact: boolean }) {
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
