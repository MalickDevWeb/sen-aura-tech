/** Leçon du programme : ordre, titre, type, durée, contenu (texte) ou lien / téléversement, puis ressources. */
import React from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { RichTextEditor } from "@/shared/components/RichTextEditor";
import { Input, Select } from "@/shared/ui";
import { LESSON_TYPE_LABELS, type LessonType } from "@/domains/academy";
import { IconBtn } from "./IconBtn";
import { LESSON_ICONS, type DraftLesson } from "./draft";
import { ResourcesEditor } from "./ResourcesEditor";

interface LessonEditorProps {
  l: DraftLesson;
  li: number;
  count: number;
  setLesson: (patch: Partial<DraftLesson>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}

export const LessonEditor: React.FC<LessonEditorProps> = ({ l, li, count, setLesson, onMove, onRemove }) => {
  const Icon = LESSON_ICONS[l.type];
  return (
    <li className="rounded-2xl border border-ink-200 bg-ink-50/60 p-4">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
        <span className="text-[12.5px] font-bold uppercase tracking-wide text-ink-600">Leçon {li + 1}</span>
        <span className="flex-1" />
        <IconBtn label="Monter la leçon" disabled={li === 0} onClick={() => onMove(-1)}>
          <ArrowUp className="h-4 w-4" />
        </IconBtn>
        <IconBtn label="Descendre la leçon" disabled={li === count - 1} onClick={() => onMove(1)}>
          <ArrowDown className="h-4 w-4" />
        </IconBtn>
        <IconBtn label="Supprimer la leçon" danger onClick={onRemove}>
          <Trash2 className="h-4 w-4" />
        </IconBtn>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_180px_120px]">
        <Input label="Titre" value={l.title} maxLength={140} onChange={(e) => setLesson({ title: e.target.value })} />
        <Select
          label="Type"
          value={l.type}
          options={(Object.keys(LESSON_TYPE_LABELS) as LessonType[]).map((t) => ({
            value: t,
            label: LESSON_TYPE_LABELS[t],
          }))}
          onChange={(e) => setLesson({ type: e.target.value as LessonType })}
        />
        <Input
          label="Durée (min)"
          type="number"
          min={0}
          max={600}
          value={l.durationMin ?? ""}
          onChange={(e) => setLesson({ durationMin: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>
      {l.type === "TEXTE" ? (
        <RichTextEditor
          className="mt-3"
          label="Contenu de la leçon"
          rows={5}
          maxLength={8000}
          value={l.content || ""}
          onChange={(content) => setLesson({ content })}
        />
      ) : (
        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_220px] md:items-end">
          <Input
            label={
              l.type === "VIDEO"
                ? "Lien de la vidéo (YouTube, Cloudinary…)"
                : l.type === "PDF"
                  ? "Lien du PDF"
                  : "Lien de la page"
            }
            placeholder="https://"
            value={l.url?.startsWith("data:") ? "Fichier téléversé" : l.url || ""}
            onChange={(e) => setLesson({ url: e.target.value })}
          />
          {(l.type === "VIDEO" || l.type === "PDF") && (
            <CloudinaryDropzone
              compact
              inline
              showPreview={false}
              value=""
              folder="sen_aura_academy_lessons"
              acceptedTypes={l.type === "VIDEO" ? "video" : "document"}
              label={l.type === "VIDEO" ? "Téléverser une vidéo" : "Téléverser un PDF"}
              onChange={(url) => url && setLesson({ url })}
            />
          )}
        </div>
      )}

      <ResourcesEditor l={l} setLesson={setLesson} />
    </li>
  );
};
