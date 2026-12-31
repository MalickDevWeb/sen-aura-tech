import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { RichTextEditor } from "@/shared/components/RichTextEditor";
import { Button, Card, Input, Select } from "@/shared/ui";
import { IconBtn } from "./IconBtn";
import { LessonEditor } from "./LessonEditor";
import { move, type DraftLesson, type DraftModule } from "./draft";

interface ModuleCardProps {
  module: DraftModule;
  index: number;
  count: number;
  setModule: (patch: Partial<DraftModule>) => void;
  setLesson: (lessonIndex: number, patch: Partial<DraftLesson>) => void;
  onModuleMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onAddLesson: () => void;
}

export const ModuleCard: React.FC<ModuleCardProps> = ({
  module,
  index,
  count,
  setModule,
  setLesson,
  onModuleMove,
  onRemove,
  onAddLesson,
}) => (
  <Card className="space-y-4">
    <div className="flex items-end gap-2">
      <span className="mb-2.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-[13px] font-extrabold text-gold-500">
        {index + 1}
      </span>
      <Input
        className="flex-1"
        label={`Titre du module ${index + 1}`}
        value={module.title}
        maxLength={120}
        onChange={(event) => setModule({ title: event.target.value })}
      />
      <div className="mb-1 flex">
        <IconBtn label="Monter le module" disabled={index === 0} onClick={() => onModuleMove(-1)}>
          <ArrowUp className="h-4 w-4" />
        </IconBtn>
        <IconBtn label="Descendre le module" disabled={index === count - 1} onClick={() => onModuleMove(1)}>
          <ArrowDown className="h-4 w-4" />
        </IconBtn>
        <IconBtn label="Supprimer le module" danger onClick={onRemove}>
          <Trash2 className="h-4 w-4" />
        </IconBtn>
      </div>
    </div>
    <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-navy-900">
      <input
        type="checkbox"
        checked={module.published}
        onChange={(event) => setModule({ published: event.target.checked })}
        className="h-4 w-4 accent-navy-900"
      />
      Publier ce module pour les apprenants
    </label>
    <div className="max-w-sm">
      <Input
        label="Date et heure d’ouverture (facultative)"
        type="datetime-local"
        value={module.opensAt}
        onChange={(event) => setModule({ opensAt: event.target.value })}
      />
      <p className="mt-1 text-[12px] text-ink-500">
        Vide : le module publié est disponible immédiatement. Une date future le garde fermé jusque-là.
      </p>
    </div>

    <div className="grid gap-4 md:grid-cols-[1fr_220px]">
      <RichTextEditor
        label="Description détaillée du module"
        value={module.description}
        onChange={(description) => setModule({ description })}
        rows={5}
        maxLength={8000}
        placeholder="Présentez le contexte, les thèmes abordés et l’intérêt du module."
      />
      <div className="space-y-3">
        <Select
          label="Niveau"
          value={module.level || ""}
          options={[
            { value: "", label: "Non défini" },
            { value: "DEBUTANT", label: "Débutant" },
            { value: "INTERMEDIAIRE", label: "Intermédiaire" },
            { value: "AVANCE", label: "Avancé" },
          ]}
          onChange={(event) =>
            setModule({
              level: (event.target.value || undefined) as DraftModule["level"],
            })
          }
        />
        <CloudinaryDropzone
          compact
          inline
          showPreview
          value={module.imageUrl}
          folder="sen_aura_academy_modules"
          acceptedTypes="image"
          label="Image du module (optionnelle)"
          onChange={(imageUrl) => setModule({ imageUrl })}
        />
      </div>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <RichTextEditor
        label="Objectifs du module"
        value={module.objectives}
        onChange={(objectives) => setModule({ objectives })}
        rows={5}
        maxLength={8000}
        placeholder="À la fin du module, l’apprenant saura..."
      />
      <RichTextEditor
        label="Prérequis"
        value={module.prerequisites}
        onChange={(prerequisites) => setModule({ prerequisites })}
        rows={5}
        maxLength={3000}
        placeholder="Connaissances ou modules nécessaires avant de commencer."
      />
    </div>

    <ol className="space-y-3">
      {module.lessons.map((lesson, lessonIndex) => (
        <LessonEditor
          key={lesson.key}
          l={lesson}
          li={lessonIndex}
          count={module.lessons.length}
          setLesson={(patch) => setLesson(lessonIndex, patch)}
          onMove={(dir) => setModule({ lessons: move(module.lessons, lessonIndex, dir) })}
          onRemove={() => setModule({ lessons: module.lessons.filter((_, i) => i !== lessonIndex) })}
        />
      ))}
    </ol>
    <Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={onAddLesson}>
      Ajouter une leçon
    </Button>
  </Card>
);
