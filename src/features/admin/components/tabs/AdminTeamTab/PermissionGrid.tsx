/**
 * Grille d'un rôle : ressources (groupées par module) × 6 actions. Case par cellule, « Tout » par ligne, en-tête de
 * colonne cliquable ; case non proposée désactivée ; ressource réservée grisée avec cadenas. Règles : domaine
 * identite (cocher une action coche « lire », décocher « lire » vide la ligne). Mobile : défilement horizontal,
 * colonne des ressources figée.
 */
import React, { useMemo } from "react";
import { Lock } from "lucide-react";
import {
  TEAM_ACTIONS,
  TEAM_ACTION_LABELS,
  cellEnabled,
  hasPermission,
  rowFull,
  toggleCell,
  toggleColumn,
  toggleRow,
  type TeamPermission,
  type TeamResource,
} from "@/domains/identite";
import { MODULE_LABELS } from "./labels";

interface PermissionGridProps {
  resources: TeamResource[];
  value: TeamPermission[];
  onChange: (next: TeamPermission[]) => void;
}

const box = "h-4 w-4 cursor-pointer accent-navy-900 disabled:cursor-not-allowed disabled:opacity-30";
const sticky = "sticky left-0 z-10 bg-white";

export const PermissionGrid: React.FC<PermissionGridProps> = ({ resources, value, onChange }) => {
  const groups = useMemo(() => {
    const by = new Map<string, TeamResource[]>();
    for (const r of resources) by.set(r.module, [...(by.get(r.module) ?? []), r]);
    return [...by.entries()];
  }, [resources]);

  return (
    <div
      className="max-h-[55vh] overflow-auto rounded-2xl border border-ink-100"
      role="region"
      aria-label="Permissions du rôle"
      tabIndex={0}
    >
      <table className="w-full min-w-[720px] border-collapse text-[13.5px]">
        <caption className="sr-only">Cochez, ressource par ressource, les actions permises par ce rôle.</caption>
        <thead className="sticky top-0 z-20 bg-ink-50">
          <tr>
            <th scope="col" className={`${sticky} z-30 bg-ink-50 px-3 py-2 text-left font-semibold text-navy-900`}>
              Ressource
            </th>
            <th scope="col" className="px-2 py-2 text-center font-semibold text-navy-900">
              Tout
            </th>
            {TEAM_ACTIONS.map((a) => (
              <th key={a} scope="col" className="px-1 py-1 text-center">
                <button
                  type="button"
                  onClick={() => onChange(toggleColumn(value, resources, a))}
                  className="rounded-lg px-2 py-1 font-semibold text-navy-900 hover:bg-gold-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy-900"
                  aria-label={`Cocher ou décocher « ${TEAM_ACTION_LABELS[a]} » sur toutes les ressources`}
                >
                  {TEAM_ACTION_LABELS[a]}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map(([module, rows]) => (
            <React.Fragment key={module}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={8}
                  className="bg-navy-50 px-3 py-1.5 text-left text-[12px] font-bold uppercase tracking-wide text-navy-700"
                >
                  {MODULE_LABELS[module] ?? module}
                </th>
              </tr>
              {rows.map((r) => (
                <tr key={r.id} className={`border-t border-ink-100 ${r.reserved ? "text-ink-400" : ""}`}>
                  <th scope="row" className={`${sticky} max-w-[15rem] px-3 py-2 text-left font-medium`}>
                    <span className={r.reserved ? "text-ink-500" : "text-navy-900"}>{r.label}</span>
                    {r.reserved && (
                      <span className="mt-0.5 flex items-center gap-1 text-[11.5px] font-normal text-ink-500">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Réservé au super-administrateur
                      </span>
                    )}
                  </th>
                  <td className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      className={box}
                      checked={!r.reserved && rowFull(value, r)}
                      disabled={r.reserved}
                      onChange={() => onChange(toggleRow(value, r))}
                      aria-label={`Tout — ${r.label}`}
                    />
                  </td>
                  {TEAM_ACTIONS.map((a) => (
                    <td key={a} className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        className={box}
                        checked={hasPermission(value, r.id, a)}
                        disabled={!cellEnabled(r, a)}
                        onChange={() => onChange(toggleCell(value, r, a))}
                        aria-label={`${TEAM_ACTION_LABELS[a]} — ${r.label}${cellEnabled(r, a) ? "" : " (non proposé)"}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};
