/** Éditeur de liste : une ligne (vignette, titre, badges) et ses actions rapides. */
import React from "react";
import { ArrowDown, ArrowUp, Copy, ImageIcon, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/shared/ui";
import type { CollectionDef, FieldValue } from "../types";
import { isOn } from "./helpers";
import { IconAction } from "./IconAction";

interface CollectionItemProps {
  def: CollectionDef;
  item: FieldValue;
  index: number;
  count: number;
  onMove: (index: number, dir: -1 | 1) => void;
  onToggleFlag: (index: number, key: string, defaultOn?: boolean) => void;
  onDuplicate: () => void;
  onEdit: (index: number) => void;
  onDelete: (index: number) => void;
}

export const CollectionItem: React.FC<CollectionItemProps> = ({
  def,
  item,
  index,
  count,
  onMove,
  onToggleFlag,
  onDuplicate,
  onEdit,
  onDelete,
}) => {
  const s = def.summary(item);
  const muted = def.flags?.some((f) => f.defaultOn && !isOn(item, f.key, f.defaultOn));
  return (
    <li className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
      <div className={`flex min-w-0 flex-1 items-center gap-3 ${muted ? "opacity-60" : ""}`}>
        <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-ink-50 text-ink-400">
          {s.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          )}
          {s.prefix && (
            <span className="absolute bottom-0 left-0 rounded-tr-lg bg-navy-900 px-1.5 text-[11px] font-bold text-on-strong">
              {s.prefix}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-navy-900">{s.title || "Sans titre"}</span>
          {s.subtitle && <span className="block truncate text-[12.5px] text-ink-600">{s.subtitle}</span>}
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {s.meta && <Badge tone="info">{s.meta}</Badge>}
            {def.flags?.map((f) => {
              const on = isOn(item, f.key, f.defaultOn);
              if (f.showWhenOn ? !on : on) return null;
              return (
                <Badge key={f.key} tone={on ? "gold" : "neutral"}>
                  {on ? f.onLabel : f.offLabel}
                </Badge>
              );
            })}
          </span>
        </span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1 sm:justify-end">
        {def.reorder && (
          <>
            <IconAction
              label="Monter"
              onClick={() => onMove(index, -1)}
              disabled={index === 0}
              icon={<ArrowUp className="h-4 w-4" />}
            />
            <IconAction
              label="Descendre"
              onClick={() => onMove(index, 1)}
              disabled={index === count - 1}
              icon={<ArrowDown className="h-4 w-4" />}
            />
          </>
        )}
        {def.flags?.map((f) => {
          const on = isOn(item, f.key, f.defaultOn);
          const Icon = f.icon;
          return (
            <IconAction
              key={f.key}
              label={f.onLabel}
              pressed={on}
              onClick={() => onToggleFlag(index, f.key, f.defaultOn)}
              icon={<Icon className="h-4 w-4" />}
            />
          );
        })}
        {def.duplicate && <IconAction label="Dupliquer" onClick={onDuplicate} icon={<Copy className="h-4 w-4" />} />}
        <IconAction label="Modifier" onClick={() => onEdit(index)} icon={<Pencil className="h-4 w-4" />} />
        <IconAction label="Supprimer" danger onClick={() => onDelete(index)} icon={<Trash2 className="h-4 w-4" />} />
      </div>
    </li>
  );
};
