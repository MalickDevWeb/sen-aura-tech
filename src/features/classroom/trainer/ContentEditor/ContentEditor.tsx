/**
 * Formateur : structure de la formation — modules → leçons (vidéo, texte, PDF, lien) → ressources.
 * Vidéos et PDF téléversés dans « sen_aura_academy_lessons » (compte Cloudinary de l'Academy côté serveur).
 * Validation : modulesSaveSchema (même règle que le serveur).
 */
import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, PlayCircle, Plus, Save, Trash2 } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { RichTextEditor } from "@/shared/components/RichTextEditor";
import { Button, Card, EmptyState, Input, Notice, Select } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { modulesSaveSchema, type CourseModuleDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { describeErrors, localKey } from "../../utils";
import { IconBtn } from "./IconBtn";
import { LessonEditor } from "./LessonEditor";
import { move, toDraft, type DraftLesson, type DraftModule } from "./draft";

export const ContentEditor: React.FC<{
  courseId: string;
  modules: CourseModuleDTO[];
  onSaved: (modules: CourseModuleDTO[]) => void;
  /** Formation archivée : lecture seule (409 au premier enregistrement refusé). */
  readOnly?: boolean;
  onArchived?: () => void;
}> = ({ courseId, modules, onSaved, readOnly, onArchived }) => {
  const [draft, setDraft] = useState<DraftModule[]>(() => toDraft(modules));
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(toDraft(modules));
    setDirty(false);
  }, [modules]);

  const update = (fn: (d: DraftModule[]) => DraftModule[]) => {
    setDraft(fn);
    setDirty(true);
    setNotice("");
  };
  const setModule = (mi: number, patch: Partial<DraftModule>) =>
    update((d) => d.map((m, i) => (i === mi ? { ...m, ...patch } : m)));
  const setLesson = (mi: number, li: number, patch: Partial<DraftLesson>) =>
    update((d) =>
      d.map((m, i) => (i === mi ? { ...m, lessons: m.lessons.map((l, j) => (j === li ? { ...l, ...patch } : l)) } : m)),
    );

  const addModule = () =>
    update((d) => [
      ...d,
      {
        key: localKey("mod"),
        id: "",
        title: `Module ${d.length + 1}`,
        description: "",
        objectives: "",
        prerequisites: "",
        imageUrl: "",
        lessons: [],
      },
    ]);
  const addLesson = (mi: number) =>
    update((d) =>
      d.map((m, i) =>
        i === mi
          ? {
              ...m,
              lessons: [
                ...m.lessons,
                { key: localKey("lec"), id: "", title: "", type: "VIDEO", url: "", content: "", resources: [] },
              ],
            }
          : m,
      ),
    );

  const save = async () => {
    const payload = {
      modules: draft.map((m) => ({
        id: m.id || undefined,
        title: m.title,
        description: m.description || undefined,
        objectives: m.objectives || undefined,
        prerequisites: m.prerequisites || undefined,
        imageUrl: m.imageUrl || undefined,
        level: m.level,
        lessons: m.lessons.map((l) => ({
          id: l.id || undefined,
          title: l.title,
          type: l.type,
          url: l.type === "TEXTE" ? "" : l.url || "",
          content: l.type === "TEXTE" ? l.content || "" : undefined,
          durationMin: l.durationMin || undefined,
          resources: l.resources.map((r) => ({ id: r.id || undefined, title: r.title, url: r.url, kind: r.kind })),
        })),
      })),
    };
    const v = validate(modulesSaveSchema, payload);
    if (!v.ok) {
      setErrors(describeErrors(v.errors));
      return;
    }
    setErrors([]);
    setSaving(true);
    const res = await classroomApi.saveModules(courseId, v.data);
    setSaving(false);
    if (!res.ok || !res.data) {
      setErrors(describeErrors(res.data?.fieldErrors || { _form: res.error || "Enregistrement impossible." }));
      if (res.status === 409) onArchived?.();
      return;
    }
    onSaved(res.data.modules);
    setNotice("Programme enregistré : vos apprenants voient les nouvelles leçons.");
  };

  return (
    <div className="space-y-4">
      {errors.length > 0 && (
        <Notice tone="error">
          <ul className="list-disc space-y-0.5 pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Notice>
      )}
      {notice && (
        <Notice tone="success" onClose={() => setNotice("")}>
          {notice}
        </Notice>
      )}

      {draft.length === 0 && (
        <EmptyState
          icon={<PlayCircle className="h-5 w-5" />}
          title="Aucun module pour le moment"
          text="Organisez votre formation en modules, puis ajoutez des leçons : vidéos, textes, PDF ou liens."
        />
      )}

      {draft.map((m, mi) => (
        <Card key={m.key} className="space-y-4">
          <div className="flex items-end gap-2">
            <span className="mb-2.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-[13px] font-extrabold text-gold-500">
              {mi + 1}
            </span>
            <Input
              className="flex-1"
              label={`Titre du module ${mi + 1}`}
              value={m.title}
              maxLength={120}
              onChange={(e) => setModule(mi, { title: e.target.value })}
            />
            <div className="mb-1 flex">
              <IconBtn label="Monter le module" disabled={mi === 0} onClick={() => update((d) => move(d, mi, -1))}>
                <ArrowUp className="h-4 w-4" />
              </IconBtn>
              <IconBtn
                label="Descendre le module"
                disabled={mi === draft.length - 1}
                onClick={() => update((d) => move(d, mi, 1))}
              >
                <ArrowDown className="h-4 w-4" />
              </IconBtn>
              <IconBtn label="Supprimer le module" danger onClick={() => update((d) => d.filter((_, i) => i !== mi))}>
                <Trash2 className="h-4 w-4" />
              </IconBtn>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <RichTextEditor
              label="Description détaillée du module"
              value={m.description}
              onChange={(description) => setModule(mi, { description })}
              rows={5}
              maxLength={8000}
              placeholder="Présentez le contexte, les thèmes abordés et l’intérêt du module."
            />
            <div className="space-y-3">
              <Select
                label="Niveau"
                value={m.level || ""}
                options={[
                  { value: "", label: "Non défini" },
                  { value: "DEBUTANT", label: "Débutant" },
                  { value: "INTERMEDIAIRE", label: "Intermédiaire" },
                  { value: "AVANCE", label: "Avancé" },
                ]}
                onChange={(e) =>
                  setModule(mi, {
                    level: (e.target.value || undefined) as DraftModule["level"],
                  })
                }
              />
              <CloudinaryDropzone
                compact
                inline
                showPreview
                value={m.imageUrl}
                folder="sen_aura_academy_modules"
                acceptedTypes="image"
                label="Image du module (optionnelle)"
                onChange={(imageUrl) => setModule(mi, { imageUrl })}
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <RichTextEditor
              label="Objectifs du module"
              value={m.objectives}
              onChange={(objectives) => setModule(mi, { objectives })}
              rows={5}
              maxLength={8000}
              placeholder="À la fin du module, l’apprenant saura..."
            />
            <RichTextEditor
              label="Prérequis"
              value={m.prerequisites}
              onChange={(prerequisites) => setModule(mi, { prerequisites })}
              rows={5}
              maxLength={3000}
              placeholder="Connaissances ou modules nécessaires avant de commencer."
            />
          </div>

          <ol className="space-y-3">
            {m.lessons.map((l, li) => (
              <LessonEditor
                key={l.key}
                l={l}
                li={li}
                count={m.lessons.length}
                setLesson={(patch) => setLesson(mi, li, patch)}
                onMove={(dir) => setModule(mi, { lessons: move(m.lessons, li, dir) })}
                onRemove={() => setModule(mi, { lessons: m.lessons.filter((_, j) => j !== li) })}
              />
            ))}
          </ol>
          <Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => addLesson(mi)}>
            Ajouter une leçon
          </Button>
        </Card>
      ))}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-200 bg-white/95 p-3 shadow-raised backdrop-blur">
        <Button variant="outline" icon={<Plus className="h-4 w-4" />} onClick={addModule}>
          Ajouter un module
        </Button>
        <span className="text-[13px] text-ink-600">
          {dirty ? "Modifications non enregistrées" : "Programme à jour"}
        </span>
        <Button
          variant="secondary"
          icon={<Save className="h-4 w-4" />}
          loading={saving}
          disabled={!dirty || readOnly}
          onClick={() => void save()}
        >
          Enregistrer le programme
        </Button>
      </div>
    </div>
  );
};
