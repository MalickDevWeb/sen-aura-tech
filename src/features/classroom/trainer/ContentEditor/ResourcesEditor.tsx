/** Ressources d'une leçon (support, exercice, lien utile) : titre, lien, type, retrait et ajout. */
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input, Select } from "@/shared/ui";
import { localKey } from "../../utils";
import { IconBtn } from "./IconBtn";
import type { DraftLesson, DraftResource } from "./draft";

export const ResourcesEditor: React.FC<{ l: DraftLesson; setLesson: (patch: Partial<DraftLesson>) => void }> = ({
  l,
  setLesson,
}) => (
  <div className="mt-3 space-y-2">
    {l.resources.map((r, ri) => (
      <div
        key={r.key}
        className="grid gap-2 rounded-xl bg-white p-2.5 md:grid-cols-[1fr_1.4fr_130px_auto] md:items-end"
      >
        <Input
          label="Ressource"
          value={r.title}
          maxLength={120}
          onChange={(e) =>
            setLesson({
              resources: l.resources.map((x, k) => (k === ri ? { ...x, title: e.target.value } : x)),
            })
          }
        />
        <Input
          label="Lien (https://)"
          value={r.url}
          onChange={(e) =>
            setLesson({
              resources: l.resources.map((x, k) => (k === ri ? { ...x, url: e.target.value } : x)),
            })
          }
        />
        <Select
          label="Type"
          value={r.kind}
          options={[
            { value: "LIEN", label: "Lien" },
            { value: "PDF", label: "PDF" },
            { value: "IMAGE", label: "Image" },
            { value: "VIDEO", label: "Vidéo" },
          ]}
          onChange={(e) =>
            setLesson({
              resources: l.resources.map((x, k) =>
                k === ri ? { ...x, kind: e.target.value as DraftResource["kind"] } : x,
              ),
            })
          }
        />
        <IconBtn
          label="Retirer la ressource"
          danger
          onClick={() => setLesson({ resources: l.resources.filter((_, k) => k !== ri) })}
        >
          <Trash2 className="h-4 w-4" />
        </IconBtn>
      </div>
    ))}
    <button
      type="button"
      onClick={() =>
        setLesson({
          resources: [...l.resources, { key: localKey("res"), id: "", title: "", url: "", kind: "LIEN" }],
        })
      }
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold-700 hover:underline"
    >
      <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter une ressource (support, exercice, lien utile)
    </button>
  </div>
);
