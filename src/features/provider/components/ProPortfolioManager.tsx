/**
 * Portfolio du prestataire : liste des réalisations publiées (GET /api/pro/portfolio),
 * masquage (PUT), suppression (DELETE). La création / modification passe par ProPortfolioUploadForm.
 */
import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Pencil, Plus, Trash2, Eye, EyeOff, MapPin, ImageIcon } from "lucide-react";
import { providerApi } from "@/services/api/endpoints/provider";
import type { PortfolioItemDTO } from "@/services/api/contract/domains/workspace";
import { proErrorMessage } from "../hooks/useProDashboard";
import { Badge, Button, Card, ConfirmDialog, EmptyState, PriceDisplay, Notice } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";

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
          {portfolio.map((item) => {
            const hidden = item.isActive === false;
            return (
              <Card
                as="li"
                key={item.id}
                padding="none"
                className={`flex flex-col overflow-hidden ${hidden ? "opacity-70" : ""}`}
              >
                <div className="relative aspect-[4/3] bg-ink-100">
                  {item.mainMediaType === "video" && item.mainMediaUrl ? (
                    <video
                      src={item.mainMediaUrl}
                      controls
                      preload="none"
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : item.mainMediaUrl ? (
                    <Image
                      src={item.mainMediaUrl}
                      alt={item.title || ""}
                      fill
                      unoptimized
                      sizes="(min-width: 1024px) 33vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-ink-400">
                      <ImageIcon className="h-8 w-8" aria-hidden="true" />
                    </span>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {item.specialty && <Badge tone="navy">{item.specialty}</Badge>}
                    {hidden && <Badge tone="neutral">Masquée</Badge>}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-navy-900">{item.title}</h3>
                  {item.description && <p className="mt-1 line-clamp-2 text-[13px] text-ink-600">{item.description}</p>}
                  <div className="mt-3 flex items-center justify-between gap-2 text-[13px] text-ink-600">
                    <span className="flex min-w-0 items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                      <span className="truncate">{item.location || "—"}</span>
                    </span>
                    {Number(item.estimatedCostFCFA) > 0 && (
                      <PriceDisplay amountFcfa={item.estimatedCostFCFA} className="shrink-0" />
                    )}
                  </div>
                  <div className="mt-auto flex gap-2 border-t border-ink-100 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      icon={<Pencil className="h-4 w-4" />}
                      onClick={() => onEdit?.(item)}
                    >
                      Modifier
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9"
                      loading={toggling === item.id}
                      icon={
                        toggling === item.id ? undefined : hidden ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )
                      }
                      aria-label={hidden ? "Afficher sur mon profil" : "Masquer de mon profil"}
                      title={hidden ? "Afficher" : "Masquer"}
                      onClick={() => handleToggleActive(item)}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 text-danger-500"
                      icon={<Trash2 className="h-4 w-4" />}
                      aria-label="Supprimer la réalisation"
                      onClick={() => setToDelete(item)}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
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
