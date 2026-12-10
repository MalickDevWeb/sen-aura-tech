/**
 * Portfolio du prestataire : liste des réalisations publiées (GET /api/pro/portfolio),
 * masquage (PUT), suppression (DELETE). La création / modification passe par ProPortfolioUploadForm.
 */
import React, { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Plus, ImageIcon, Trash2 } from "lucide-react";
import { providerApi } from "@/services/api/endpoints/provider";
import type { PortfolioItemDTO } from "@/services/api/contract/domains/workspace";
import { proErrorMessage } from "../../hooks/useProDashboard";
import { BulkSelectionBar, Button, ConfirmDialog, EmptyState, Notice, runBatchAction } from "@/shared/ui";
import { useTableSelection } from "@/shared/ui/DataTable/useTableSelection";
import { TabHeader } from "@/shared/components/workspace";
import { PortfolioItemCard } from "./PortfolioItemCard";

interface ProPortfolioManagerProps {
  /** Autre prestataire (vue publique / admin). Absent ou = soi : ses propres réalisations, masquées comprises. */
  proId?: string;
  onEdit?: (item: PortfolioItemDTO) => void;
  onCreate?: () => void;
  /** Message affiché après une création / modification */
  notice?: string;
}

export const ProPortfolioManager: React.FC<ProPortfolioManagerProps> = ({ proId, onEdit, onCreate, notice }) => {
  const [portfolio, setPortfolio] = useState<PortfolioItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState<PortfolioItemDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [bulkDeleteRows, setBulkDeleteRows] = useState<{ rows: PortfolioItemDTO[]; clear: () => void } | null>(null);
  const closeDelete = useCallback(() => setToDelete(null), []);
  const canSelect = !proId;
  const sel = useTableSelection(canSelect, portfolio, portfolio, portfolio, (p) => p.id);

  const bulkSetActive = async (rows: PortfolioItemDTO[], isActive: boolean, clear: () => void) => {
    setError("");
    const res = await runBatchAction(rows, async (item) => {
      const r = await providerApi.updatePortfolioItem(item.id, { isActive });
      if (r.ok && r.data?.portfolio) {
        const saved = r.data.portfolio;
        setPortfolio((prev) => prev.map((p) => (p.id === item.id ? saved : p)));
      }
      return r;
    });
    if (res.failed > 0) setError(`${res.succeeded} modifiée(s), ${res.failed} échec(s) : ${res.firstError}`);
    clear();
  };

  const confirmBulkDelete = async () => {
    if (!bulkDeleteRows) return;
    setDeleting(true);
    setError("");
    const deletedIds = new Set<string>();
    const res = await runBatchAction(bulkDeleteRows.rows, async (item) => {
      const r = await providerApi.deletePortfolioItem(item.id);
      if (r.ok) deletedIds.add(item.id);
      return r;
    });
    if (deletedIds.size > 0) setPortfolio((prev) => prev.filter((p) => !deletedIds.has(p.id)));
    if (res.failed > 0) setError(`${res.succeeded} supprimée(s), ${res.failed} échec(s) : ${res.firstError}`);
    setDeleting(false);
    bulkDeleteRows.clear();
    setBulkDeleteRows(null);
  };

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await providerApi.portfolio(proId);
    if (res.ok) setPortfolio(res.data?.portfolio ?? []);
    else {
      setError(proErrorMessage(res, "Impossible de charger vos réalisations."));
      setPortfolio([]);
    }
    setLoading(false);
  }, [proId]);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setError("");
    const res = await providerApi.deletePortfolioItem(toDelete.id);
    if (res.ok) setPortfolio((prev) => prev.filter((p) => p.id !== toDelete.id));
    else setError(proErrorMessage(res, "Impossible de supprimer cette réalisation."));
    setToDelete(null);
    setDeleting(false);
  };

  const handleToggleActive = async (item: PortfolioItemDTO) => {
    setToggling(item.id);
    setError("");
    const res = await providerApi.updatePortfolioItem(item.id, { isActive: item.isActive === false });
    if (res.ok && res.data?.portfolio) {
      const saved = res.data.portfolio;
      setPortfolio((prev) => prev.map((p) => (p.id === item.id ? saved : p)));
    } else setError(proErrorMessage(res, "La visibilité n'a pas pu être modifiée."));
    setToggling(null);
  };

  return (
    <div className="space-y-5">
      <TabHeader
        title="Portfolio"
        count={loading ? undefined : portfolio.length}
        subtitle="Vos chantiers et prestations en photo ou vidéo : ils rassurent les clients sur la Marketplace."
        actions={
          onCreate && (
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={onCreate}>
              Nouvelle réalisation
            </Button>
          )
        }
      />

      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      {loading ? (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label="Chargement du portfolio"
        >
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </div>
      ) : portfolio.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="h-5 w-5" />}
          title="Aucune réalisation publiée"
          text="Publiez votre premier chantier pour apparaître dans le catalogue et attirer des clients."
          action={
            onCreate && (
              <Button size="sm" onClick={onCreate}>
                Publier ma première réalisation
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {canSelect && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-navy-900">
              <input type="checkbox" checked={sel.allVisibleSelected} onChange={sel.toggleAllVisible} className="h-4 w-4 rounded border-ink-300 accent-navy-900" />
              Tout sélectionner ({portfolio.length})
            </label>
          )}
          {canSelect && (
            <BulkSelectionBar
              selectedRows={sel.selectedRows}
              totalFilteredCount={sel.selectableFilteredCount}
              allVisibleSelected={sel.allVisibleSelected}
              allFilteredSelected={sel.allFilteredSelected}
              onToggleSelectAllVisible={sel.toggleAllVisible}
              onSelectAllFiltered={sel.selectAllFiltered}
              onClear={sel.clearSelection}
              bulkActions={[
                { label: "Masquer", icon: <EyeOff className="h-4 w-4" />, onClick: (r, c) => bulkSetActive(r, false, c) },
                { label: "Afficher", icon: <Eye className="h-4 w-4" />, onClick: (r, c) => bulkSetActive(r, true, c) },
                { label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: (r, c) => setBulkDeleteRows({ rows: r, clear: c }) },
              ]}
            />
          )}
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {portfolio.map((item) => (
              <PortfolioItemCard
                key={item.id}
                item={item}
                toggling={toggling}
                selectable={canSelect}
                selected={sel.selectedKeys.has(item.id)}
                onToggleSelect={() => sel.toggleRow(item.id)}
                onEdit={onEdit}
                onToggleActive={handleToggleActive}
                onDelete={setToDelete}
              />
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={closeDelete}
        onConfirm={handleDelete}
        title="Supprimer cette réalisation ?"
        message={
          toDelete ? `« ${toDelete.title} » sera retirée de votre profil. Cette action est irréversible.` : undefined
        }
        confirmLabel="Supprimer"
        danger
        loading={deleting}
      />
      <ConfirmDialog
        open={!!bulkDeleteRows}
        onClose={() => setBulkDeleteRows(null)}
        onConfirm={confirmBulkDelete}
        title={`Supprimer ${bulkDeleteRows?.rows.length ?? 0} réalisation(s) ?`}
        message="Les réalisations sélectionnées seront retirées de votre profil. Cette action est irréversible."
        confirmLabel="Supprimer"
        danger
        loading={deleting}
      />
    </div>
  );
};

export default ProPortfolioManager;
