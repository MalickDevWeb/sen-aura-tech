/** Carte d'une réalisation du portfolio : média, infos, actions (modifier, masquer, supprimer). */
import React from "react";
import Image from "next/image";
import { Pencil, Trash2, Eye, EyeOff, MapPin, ImageIcon } from "lucide-react";
import type { PortfolioItemDTO } from "@/services/api/contract/domains/workspace";
import { Badge, Button, Card, PriceDisplay } from "@/shared/ui";
import { cloudinaryImage } from "@/shared/utils/media";

export const PortfolioItemCard: React.FC<{
  item: PortfolioItemDTO;
  toggling: string | null;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onEdit?: (item: PortfolioItemDTO) => void;
  onToggleActive: (item: PortfolioItemDTO) => void;
  onDelete: (item: PortfolioItemDTO) => void;
}> = ({ item, toggling, selectable, selected, onToggleSelect, onEdit, onToggleActive, onDelete }) => {
  const hidden = item.isActive === false;
  return (
    <Card
      as="li"
      padding="none"
      className={`flex flex-col overflow-hidden ${selected ? "border-gold-400!" : ""} ${hidden ? "opacity-70" : ""}`}
    >
      <div className="relative aspect-[4/3] bg-ink-100">
        {item.mainMediaType === "video" && item.mainMediaUrl ? (
          <video src={item.mainMediaUrl} controls preload="none" playsInline className="h-full w-full object-cover" />
        ) : item.mainMediaUrl ? (
          <Image
            src={cloudinaryImage(item.mainMediaUrl, 800)}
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
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {selectable && (
            <input
              type="checkbox"
              checked={!!selected}
              onChange={() => onToggleSelect?.()}
              aria-label={`Sélectionner ${item.title || "cette réalisation"}`}
              className="h-4 w-4 cursor-pointer rounded border-ink-300 bg-white accent-navy-900 shadow-sm"
            />
          )}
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
          {item.estimatedCostFCFA ? <PriceDisplay amountFcfa={item.estimatedCostFCFA} className="shrink-0" /> : null}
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
              toggling === item.id ? undefined : hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />
            }
            aria-label={hidden ? "Afficher sur mon profil" : "Masquer de mon profil"}
            title={hidden ? "Afficher" : "Masquer"}
            onClick={() => onToggleActive(item)}
          />
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 text-danger-500"
            icon={<Trash2 className="h-4 w-4" />}
            aria-label="Supprimer la réalisation"
            onClick={() => onDelete(item)}
          />
        </div>
      </div>
    </Card>
  );
};
