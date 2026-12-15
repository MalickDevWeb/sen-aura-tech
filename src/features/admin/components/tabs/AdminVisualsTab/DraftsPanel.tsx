/** « Mes brouillons » : visuels remplacés ou retirés par la personne connectée ; Restaurer, ou supprimer (ADMIN). */
import React from "react";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { VISUAL_DRAFT_REASON_LABELS, siteVisualSlot } from "@/domains/contenu";
import type { VisualDraftDTO } from "@/services/api/contract/domains/site-visuals";
import { Badge, BulkSelectionBar, Button, EmptyState, Notice, cardClass } from "@/shared/ui";
import { useTableSelection } from "@/shared/ui/DataTable/useTableSelection";
import { formatDate } from "@/shared/utils/format";
import { VisualPreview } from "./VisualPreview";

export const DraftsPanel: React.FC<{
  drafts: VisualDraftDTO[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  canEdit: boolean;
  isAdmin: boolean;
  busy: string | null;
  onRestore: (d: VisualDraftDTO) => void;
  onPurge: (d: VisualDraftDTO) => void;
  onBulkRestore?: (rows: VisualDraftDTO[], clear: () => void) => void;
  onBulkPurge?: (rows: VisualDraftDTO[], clear: () => void) => void;
}> = ({ drafts, loading, error, onRetry, canEdit, isAdmin, busy, onRestore, onPurge, onBulkRestore, onBulkPurge }) => {
  const selectable = (canEdit && !!onBulkRestore) || (isAdmin && !!onBulkPurge);
  const sel = useTableSelection(selectable, drafts, drafts, drafts, (d) => d.id);
  if (error)
    return (
      <Notice
        tone="error"
        action={
          <Button size="sm" variant="ghost" onClick={onRetry}>
            Réessayer
          </Button>
        }
      >
        {error}
      </Notice>
    );
  if (loading)
    return (
      <p role="status" className="flex items-center gap-2 text-[14px] text-ink-600">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Chargement de vos brouillons…
      </p>
    );
  if (drafts.length === 0)
    return (
      <EmptyState
        title="Aucun brouillon"
        text="Quand vous remplacez ou retirez un visuel, l'ancien arrive ici : vous pourrez le remettre en ligne à tout moment."
      />
    );
  return (
    <div className="space-y-3">
      {selectable && (
        <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-navy-900">
          <input
            type="checkbox"
            checked={sel.allVisibleSelected}
            onChange={sel.toggleAllVisible}
            className="h-4 w-4 rounded border-ink-300 accent-navy-900"
          />
          Tout sélectionner ({drafts.length})
        </label>
      )}
      {selectable && (
        <BulkSelectionBar
          selectedRows={sel.selectedRows}
          totalFilteredCount={sel.selectableFilteredCount}
          allVisibleSelected={sel.allVisibleSelected}
          allFilteredSelected={sel.allFilteredSelected}
          onToggleSelectAllVisible={sel.toggleAllVisible}
          onSelectAllFiltered={sel.selectAllFiltered}
          onClear={sel.clearSelection}
          bulkActions={[
            ...(canEdit && onBulkRestore
              ? [{ label: "Remettre en ligne", icon: <RotateCcw className="h-4 w-4" />, onClick: onBulkRestore }]
              : []),
            ...(isAdmin && onBulkPurge
              ? [
                  {
                    label: "Supprimer définitivement",
                    icon: <Trash2 className="h-4 w-4" />,
                    tone: "danger" as const,
                    onClick: onBulkPurge,
                  },
                ]
              : []),
          ]}
        />
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {drafts.map((d) => {
          const slot = siteVisualSlot(d.slot);
          return (
            <li key={d.id}>
              <article
                className={`${cardClass} flex h-full flex-col overflow-hidden ${sel.selectedKeys.has(d.id) ? "border-gold-400!" : ""}`}
              >
                <VisualPreview src={d.url} ratio={slot?.ratio ?? "16:9"} alt={`Brouillon : ${slot?.label ?? d.slot}`} />
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectable && (
                      <input
                        type="checkbox"
                        checked={sel.selectedKeys.has(d.id)}
                        onChange={() => sel.toggleRow(d.id)}
                        aria-label={`Sélectionner le brouillon ${slot?.label ?? d.slot}`}
                        className="h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 accent-navy-900"
                      />
                    )}
                    <Badge tone={d.reason === "RETIRE" ? "warning" : "info"}>
                      {VISUAL_DRAFT_REASON_LABELS[d.reason]}
                    </Badge>
                    <span className="text-[12px] text-ink-500">{formatDate(d.createdAt, { withTime: true })}</span>
                  </div>
                  <h3 className="text-[15px] font-bold leading-snug text-navy-900">{slot?.label ?? d.slot}</h3>
                  <p className="text-[12.5px] text-ink-600">{slot?.page ?? "Emplacement retiré du site"}</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    {canEdit && slot && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<RotateCcw className="h-4 w-4" />}
                        loading={busy === d.id}
                        onClick={() => onRestore(d)}
                      >
                        Remettre en ligne
                      </Button>
                    )}
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger-500"
                        icon={<Trash2 className="h-4 w-4" />}
                        disabled={busy === d.id}
                        onClick={() => onPurge(d)}
                      >
                        Supprimer définitivement
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
