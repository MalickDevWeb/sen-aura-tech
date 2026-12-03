/**
 * Formateur : devoirs, exercices et quiz (questions à choix, bonne réponse cochée).
 * Les quiz sont corrigés automatiquement ; devoirs et exercices se corrigent dans « Corrections ».
 */
import React, { useState } from "react";
import { CheckCircle2, ClipboardList, HelpCircle, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, Chips, EmptyState, Input, Notice, Select, Textarea } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { ASSIGNMENT_KIND_LABELS, type AssignmentKind } from "@/domains/academy";
import {
  assignmentCreateSchema,
  type AssignmentDTO,
  type CourseModuleDTO,
  type SubmissionDTO,
} from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { describeErrors, fmtDateTime, fromLocalInput, localKey } from "../utils";

type DraftQuestion = { key: string; text: string; options: string[]; correctIndex: number };
const newQuestion = (): DraftQuestion => ({ key: localKey("q"), text: "", options: ["", ""], correctIndex: 0 });
const EMPTY = {
  kind: "DEVOIR" as AssignmentKind,
  title: "",
  instructions: "",
  moduleId: "",
  dueAt: "",
  maxScore: "20",
};

export const AssignmentsPanel: React.FC<{
  courseId: string;
  modules: CourseModuleDTO[];
  assignments: AssignmentDTO[];
  submissions: SubmissionDTO[];
  onChange: (a: AssignmentDTO[]) => void;
}> = ({ courseId, modules, assignments, submissions, onChange }) => {
  const [form, setForm] = useState(EMPTY);
  const [questions, setQuestions] = useState<DraftQuestion[]>([newQuestion()]);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const setQ = (qi: number, patch: Partial<DraftQuestion>) =>
    setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...patch } : q)));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      kind: form.kind,
      title: form.title,
      instructions: form.instructions,
      moduleId: form.moduleId || undefined,
      dueAt: fromLocalInput(form.dueAt),
      maxScore: Number(form.maxScore) || 20,
      questions:
        form.kind === "QUIZ"
          ? questions.map((q) => ({ text: q.text, options: q.options, correctIndex: q.correctIndex }))
          : undefined,
    };
    const v = validate(assignmentCreateSchema, payload);
    if (!v.ok) {
      setErrors(describeErrors(v.errors));
      return;
    }
    setErrors([]);
    setSaving(true);
    const res = await classroomApi.createAssignment(courseId, v.data);
    setSaving(false);
    if (!res.ok || !res.data) {
      setErrors(
        describeErrors(
          (res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors || {
            _form: res.error || "Création impossible.",
          },
        ),
      );
      return;
    }
    onChange([...assignments, res.data.assignment]);
    setForm(EMPTY);
    setQuestions([newQuestion()]);
    setNotice(
      `${ASSIGNMENT_KIND_LABELS[res.data.assignment.kind]} publié : vos apprenants le voient dans leur salle de classe.`,
    );
  };

  const remove = async (a: AssignmentDTO) => {
    const res = await classroomApi.deleteAssignment(a.id);
    if (res.ok) onChange(assignments.filter((x) => x.id !== a.id));
    else setErrors([res.error || "Suppression impossible."]);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.15fr]">
      <Card>
        <CardHeader title={`Travaux publiés${assignments.length ? ` (${assignments.length})` : ""}`} />
        {assignments.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="Aucun travail pour le moment"
            text="Publiez un devoir, un exercice ou un quiz pour évaluer vos apprenants."
          />
        ) : (
          <ul className="divide-y divide-ink-100">
            {assignments.map((a) => {
              const subs = submissions.filter((s) => s.assignmentId === a.id);
              const toGrade = subs.filter((s) => s.status === "RENDU").length;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                      {a.title}{" "}
                      <Badge tone={a.kind === "QUIZ" ? "info" : "gold"}>{ASSIGNMENT_KIND_LABELS[a.kind]}</Badge>
                    </span>
                    <span className="block text-[12.5px] text-ink-600">
                      {a.dueAt ? `À rendre avant le ${fmtDateTime(a.dueAt)} · ` : ""}
                      {a.kind === "QUIZ" ? `${a.questions?.length ?? 0} question(s) · ` : ""}
                      Noté sur {a.maxScore} · {subs.length} rendu(s){toGrade ? ` · ${toGrade} à corriger` : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void remove(a)}
                    disabled={subs.length > 0}
                    title={subs.length ? "Déjà rendu par des apprenants" : "Supprimer"}
                    aria-label={`Supprimer ${a.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-danger-500 hover:bg-danger-500/10 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Nouveau travail" />
        <form onSubmit={(e) => void create(e)} noValidate className="space-y-3">
          <Chips
            items={(Object.keys(ASSIGNMENT_KIND_LABELS) as AssignmentKind[]).map((k) => ({
              id: k,
              label: ASSIGNMENT_KIND_LABELS[k],
            }))}
            value={form.kind}
            onChange={(k) => setForm((f) => ({ ...f, kind: k }))}
          />
          <Input
            label="Titre"
            required
            maxLength={140}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <Textarea
            label="Consignes"
            required
            rows={3}
            maxLength={3000}
            value={form.instructions}
            onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label="Module"
              value={form.moduleId}
              options={[
                { value: "", label: "Toute la formation" },
                ...modules.map((m, i) => ({ value: m.id, label: `${i + 1}. ${m.title}` })),
              ]}
              onChange={(e) => setForm((f) => ({ ...f, moduleId: e.target.value }))}
            />
            <Input
              label="Date limite"
              type="datetime-local"
              value={form.dueAt}
              onChange={(e) => setForm((f) => ({ ...f, dueAt: e.target.value }))}
            />
            <Input
              label="Noté sur"
              type="number"
              min={1}
              max={100}
              value={form.maxScore}
              onChange={(e) => setForm((f) => ({ ...f, maxScore: e.target.value }))}
            />
          </div>

          {form.kind === "QUIZ" && (
            <div className="space-y-3 rounded-2xl bg-ink-50 p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-bold text-navy-900">
                <HelpCircle className="h-4 w-4 text-gold-700" aria-hidden="true" /> Questions (cochez la bonne réponse)
              </p>
              {questions.map((q, qi) => (
                <fieldset key={q.key} className="rounded-xl border border-ink-200 bg-white p-3">
                  <legend className="px-1 text-[12.5px] font-bold text-ink-600">Question {qi + 1}</legend>
                  <Input
                    label="Énoncé"
                    maxLength={300}
                    value={q.text}
                    onChange={(e) => setQ(qi, { text: e.target.value })}
                  />
                  <div className="mt-2 space-y-1.5">
                    {q.options.map((o, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${q.key}`}
                          checked={q.correctIndex === oi}
                          onChange={() => setQ(qi, { correctIndex: oi })}
                          aria-label={`Réponse ${oi + 1} : bonne réponse`}
                          className="h-4 w-4 accent-gold-500"
                        />
                        <input
                          value={o}
                          maxLength={200}
                          onChange={(e) =>
                            setQ(qi, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })
                          }
                          placeholder={`Réponse ${oi + 1}`}
                          aria-label={`Réponse ${oi + 1}`}
                          className="h-9 flex-1 rounded-lg border border-ink-200 px-3 text-[13.5px] text-navy-900 focus:border-gold-500 focus:outline-none"
                        />
                        {q.options.length > 2 && (
                          <button
                            type="button"
                            aria-label={`Retirer la réponse ${oi + 1}`}
                            onClick={() =>
                              setQ(qi, {
                                options: q.options.filter((_, k) => k !== oi),
                                correctIndex:
                                  q.correctIndex >= oi && q.correctIndex > 0 ? q.correctIndex - 1 : q.correctIndex,
                              })
                            }
                            className="text-danger-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {q.options.length < 6 && (
                      <button
                        type="button"
                        onClick={() => setQ(qi, { options: [...q.options, ""] })}
                        className="text-[13px] font-semibold text-gold-700 hover:underline"
                      >
                        + Ajouter une réponse
                      </button>
                    )}
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}
                        className="text-[13px] font-semibold text-danger-500 hover:underline"
                      >
                        Retirer la question
                      </button>
                    )}
                  </div>
                </fieldset>
              ))}
              <Button
                size="sm"
                variant="outline"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => setQuestions((qs) => [...qs, newQuestion()])}
              >
                Ajouter une question
              </Button>
            </div>
          )}

          {errors.length > 0 && (
            <Notice tone="error">
              <ul className="list-disc space-y-0.5 pl-5">
                {errors.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Notice>
          )}
          {notice && (
            <Notice tone="success" onClose={() => setNotice("")}>
              {notice}
            </Notice>
          )}
          <Button type="submit" variant="secondary" loading={saving} icon={<CheckCircle2 className="h-4 w-4" />}>
            Publier
          </Button>
        </form>
      </Card>
    </div>
  );
};
