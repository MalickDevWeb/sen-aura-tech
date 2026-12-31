/**
 * Formateur : structure de la formation — modules → leçons (vidéo, texte, PDF, lien) → ressources.
 * Vidéos et PDF téléversés dans « sen_aura_academy_lessons » (compte Cloudinary de l'Academy côté serveur).
 * Validation : modulesSaveSchema (même règle que le serveur).
 */
import React, { useEffect, useState } from "react";
import { PlayCircle, Plus, Save } from "lucide-react";
import { Button, EmptyState, Notice } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { modulesSaveSchema, type CourseModuleDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { describeErrors, fromLocalInput, localKey } from "../../utils";
import { ModuleCard } from "./ModuleCard";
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
        published: false,
        opensAt: "",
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
        published: m.published,
        opensAt: fromLocalInput(m.opensAt),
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

      {draft.map((module, index) => (
        <ModuleCard
          key={module.key}
          module={module}
          index={index}
          count={draft.length}
          setModule={(patch) => setModule(index, patch)}
          setLesson={(lessonIndex, patch) => setLesson(index, lessonIndex, patch)}
          onModuleMove={(dir) => update((current) => move(current, index, dir))}
          onRemove={() => update((current) => current.filter((_, i) => i !== index))}
          onAddLesson={() => addLesson(index)}
        />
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
