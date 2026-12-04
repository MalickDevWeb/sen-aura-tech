/** Un emplacement : aperçu, état (par défaut / remplacé), Remplacer (photo ou GIF) et Retirer. */
import React, { useRef } from "react";
import { RotateCcw, Upload } from "lucide-react";
import type { SiteVisualSlotDef } from "@/domains/contenu";
import type { SiteVisualDTO } from "@/services/api/contract/domains/site-visuals";
import { Badge, Button, cardClass } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { VisualPreview } from "./VisualPreview";

const isGif = (url: string) => /\.gif(\?|$)/i.test(url);

export const VisualSlotCard: React.FC<{
  slot: SiteVisualSlotDef;
  visual?: SiteVisualDTO;
  canEdit: boolean;
  busy: boolean;
  /** Progression de l'import (0–100), null hors import */
  percent: number | null;
  onReplace: (file: File) => void;
  onRemove: () => void;
}> = ({ slot, visual, canEdit, busy, percent, onReplace, onRemove }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const src = visual?.url || slot.defaultSrc;
  const inputId = `visuel-${slot.key.replace(/\W/g, "-")}`;
  return (
    <article className={`${cardClass} flex h-full flex-col overflow-hidden`} aria-labelledby={`${inputId}-titre`}>
      <VisualPreview src={src} ratio={slot.ratio} alt={`Aperçu : ${slot.label}`} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {visual ? <Badge tone="gold">Remplacé</Badge> : <Badge tone="neutral">Par défaut</Badge>}
          {isGif(src) && <Badge tone="info">Animé</Badge>}
          <Badge tone="navy">{slot.ratio}</Badge>
        </div>
        <h3 id={`${inputId}-titre`} className="text-[15px] font-bold leading-snug text-navy-900">
          {slot.label}
        </h3>
        <p className="text-[12.5px] text-ink-600">
          {slot.page}
          {visual?.updatedAt ? ` · remplacé le ${formatDate(visual.updatedAt, { withTime: true })}` : ""}
        </p>
        {canEdit && (
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              icon={<Upload className="h-4 w-4" />}
              loading={busy}
              onClick={() => fileRef.current?.click()}
              aria-describedby={`${inputId}-titre`}
            >
              {percent !== null ? `Import… ${percent} %` : "Remplacer"}
            </Button>
            {visual && (
              <Button
                size="sm"
                variant="ghost"
                icon={<RotateCcw className="h-4 w-4" />}
                disabled={busy}
                onClick={onRemove}
                aria-describedby={`${inputId}-titre`}
              >
                Retirer
              </Button>
            )}
            <input
              ref={fileRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              aria-label={`Nouveau visuel pour ${slot.label}`}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onReplace(f);
              }}
            />
          </div>
        )}
      </div>
    </article>
  );
};
