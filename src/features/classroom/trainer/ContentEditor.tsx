/**
 * Formateur : structure de la formation — modules → leçons (vidéo, texte, PDF, lien) → ressources.
 * Vidéos et PDF téléversés dans « sen_aura_academy_lessons » (compte Cloudinary de l'Academy côté serveur).
 * Validation : modulesSaveSchema (même règle que le serveur).
 */
import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, FileText, Link2, PlayCircle, Plus, Save, Trash2, Type } from "lucide-react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Button, Card, EmptyState, Input, Notice, Select, Textarea } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { LESSON_TYPE_LABELS, type LessonType } from "@/domains/academy";
import {
  modulesSaveSchema,
  type CourseModuleDTO,
  type LessonDTO,
  type LessonResourceDTO,
} from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { describeErrors, localKey } from "../utils";

type DraftResource = LessonResourceDTO & { key: string };
type DraftLesson = Omit<LessonDTO, "resources"> & { key: string; resources: DraftResource[] };
type DraftModule = { key: string; id: string; title: string; lessons: DraftLesson[] };

const toDraft = (modules: CourseModuleDTO[]): DraftModule[] =>
  modules.map((m) => ({
    key: m.id,
    id: m.id,
    title: m.title,
    lessons: m.lessons.map((l) => ({ ...l, key: l.id, resources: l.resources.map((r) => ({ ...r, key: r.id })) })),
  }));

const LESSON_ICONS: Record<LessonType, React.ComponentType<{ className?: string }>> = {
  VIDEO: PlayCircle,
  TEXTE: Type,
  PDF: FileText,
  LIEN: Link2,
};

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

const IconBtn: React.FC<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}> = ({ label, onClick, disabled, danger, children }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors disabled:opacity-30 ${danger ? "text-danger-500 hover:bg-danger-500/10" : "text-navy-900 hover:bg-ink-100"}`}
  >
    {children}
  </button>
);

export const ContentEditor: React.FC<{
  courseId: string;
  modules: CourseModuleDTO[];
  onSaved: (modules: CourseModuleDTO[]) => void;
}> = ({ courseId, modules, onSaved }) => {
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
    update((d) => [...d, { key: localKey("mod"), id: "", title: `Module ${d.length + 1}`, lessons: [] }]);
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
      setErrors(
        describeErrors(
          (res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors || {
            _form: res.error || "Enregistrement impossible.",
          },
        ),
      );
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

          <ol className="space-y-3">
            {m.lessons.map((l, li) => {
              const Icon = LESSON_ICONS[l.type];
              return (
                <li key={l.key} className="rounded-2xl border border-ink-200 bg-ink-50/60 p-4">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
                    <span className="text-[12.5px] font-bold uppercase tracking-wide text-ink-600">Leçon {li + 1}</span>
                    <span className="flex-1" />
                    <IconBtn
                      label="Monter la leçon"
                      disabled={li === 0}
                      onClick={() => setModule(mi, { lessons: move(m.lessons, li, -1) })}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn
                      label="Descendre la leçon"
                      disabled={li === m.lessons.length - 1}
                      onClick={() => setModule(mi, { lessons: move(m.lessons, li, 1) })}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn
                      label="Supprimer la leçon"
                      danger
                      onClick={() => setModule(mi, { lessons: m.lessons.filter((_, j) => j !== li) })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-[1fr_180px_120px]">
                    <Input
                      label="Titre"
                      value={l.title}
                      maxLength={140}
                      onChange={(e) => setLesson(mi, li, { title: e.target.value })}
                    />
                    <Select
                      label="Type"
                      value={l.type}
                      options={(Object.keys(LESSON_TYPE_LABELS) as LessonType[]).map((t) => ({
                        value: t,
                        label: LESSON_TYPE_LABELS[t],
                      }))}
                      onChange={(e) => setLesson(mi, li, { type: e.target.value as LessonType })}
                    />
                    <Input
                      label="Durée (min)"
                      type="number"
                      min={0}
                      max={600}
                      value={l.durationMin ?? ""}
                      onChange={(e) =>
                        setLesson(mi, li, { durationMin: e.target.value ? Number(e.target.value) : undefined })
                      }
                    />
                  </div>
                  {l.type === "TEXTE" ? (
                    <Textarea
                      className="mt-3"
                      label="Contenu de la leçon"
                      rows={5}
                      maxLength={8000}
                      value={l.content || ""}
                      onChange={(e) => setLesson(mi, li, { content: e.target.value })}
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
                        onChange={(e) => setLesson(mi, li, { url: e.target.value })}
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
                          onChange={(url) => url && setLesson(mi, li, { url })}
                        />
                      )}
                    </div>
                  )}

                  {/* Ressources */}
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
                            setLesson(mi, li, {
                              resources: l.resources.map((x, k) => (k === ri ? { ...x, title: e.target.value } : x)),
                            })
                          }
                        />
                        <Input
                          label="Lien (https://)"
                          value={r.url}
                          onChange={(e) =>
                            setLesson(mi, li, {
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
                            setLesson(mi, li, {
                              resources: l.resources.map((x, k) =>
                                k === ri ? { ...x, kind: e.target.value as DraftResource["kind"] } : x,
                              ),
                            })
                          }
                        />
                        <IconBtn
                          label="Retirer la ressource"
                          danger
                          onClick={() => setLesson(mi, li, { resources: l.resources.filter((_, k) => k !== ri) })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconBtn>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setLesson(mi, li, {
                          resources: [
                            ...l.resources,
                            { key: localKey("res"), id: "", title: "", url: "", kind: "LIEN" },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold-700 hover:underline"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter une ressource (support, exercice, lien
                      utile)
                    </button>
                  </div>
                </li>
              );
            })}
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
          disabled={!dirty}
          onClick={() => void save()}
        >
          Enregistrer le programme
        </Button>
      </div>
    </div>
  );
};
