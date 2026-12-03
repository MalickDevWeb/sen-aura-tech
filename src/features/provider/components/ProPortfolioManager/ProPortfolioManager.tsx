/**
 * Portfolio du prestataire : liste des réalisations publiées (GET /api/pro/portfolio),
 * masquage (PUT), suppression (DELETE). La création / modification passe par ProPortfolioUploadForm.
 */
import React, { useCallback, useEffect, useState } from "react";
import { Plus, ImageIcon } from "lucide-react";
import { providerApi } from "@/services/api/endpoints/provider";
import type { PortfolioItemDTO } from "@/services/api/contract/domains/workspace";
import { proErrorMessage } from "../../hooks/useProDashboard";
import { Button, ConfirmDialog, EmptyState, Notice } from "@/shared/ui";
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
  const closeDelete = useCallback(() => setToDelete(null), []);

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
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {portfolio.map((item) => (
            <PortfolioItemCard
              key={item.id}
              item={item}
              toggling={toggling}
              onEdit={onEdit}
              onToggleActive={handleToggleActive}
              onDelete={setToDelete}
            />
          ))}
        </ul>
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
    </div>
  );
};

export default ProPortfolioManager;
