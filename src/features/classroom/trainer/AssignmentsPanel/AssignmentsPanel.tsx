/**
 * Formateur : devoirs, exercices et quiz (questions à choix, bonne réponse cochée).
 * Les quiz sont corrigés automatiquement ; devoirs et exercices se corrigent dans « Corrections ».
 */
import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, Card, CardHeader, Chips, Input, Notice, Select, Textarea } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { ASSIGNMENT_KIND_LABELS, type AssignmentKind } from "@/domains/academy";
import {
  assignmentCreateSchema,
  type AssignmentDTO,
  type CourseModuleDTO,
  type SubmissionDTO,
} from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { describeErrors, fromLocalInput } from "../../utils";
import { newQuestion, type DraftQuestion } from "./quizDraft";
import { QuizQuestionsEditor } from "./QuizQuestionsEditor";
import { PublishedAssignmentsCard } from "./PublishedAssignmentsCard";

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
  /** Relit les rendus (un travail rendu entre-temps ne se supprime plus). */
  onReload: () => void;
}> = ({ courseId, modules, assignments, submissions, onChange, onReload }) => {
  const [form, setForm] = useState(EMPTY);
  const [questions, setQuestions] = useState<DraftQuestion[]>([newQuestion()]);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [removeError, setRemoveError] = useState("");
  const [saving, setSaving] = useState(false);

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
      setErrors(describeErrors(res.data?.fieldErrors || { _form: res.error || "Création impossible." }));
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
    setRemoveError("");
    const res = await classroomApi.deleteAssignment(a.id);
    if (res.ok) return onChange(assignments.filter((x) => x.id !== a.id));
    setRemoveError(res.error || "Suppression impossible.");
    // 409 : des apprenants ont rendu ce travail entre-temps → les rendus affichés sont relus.
    if (res.status === 409) onReload();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.15fr]">
      <div className="space-y-3">
        {removeError && (
          <Notice tone="error" onClose={() => setRemoveError("")}>
            {removeError}
          </Notice>
        )}
        <PublishedAssignmentsCard
          assignments={assignments}
          submissions={submissions}
          onRemove={(a) => void remove(a)}
        />
      </div>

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
              label="Module associé (facultatif)"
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

          {form.kind === "QUIZ" && <QuizQuestionsEditor questions={questions} setQuestions={setQuestions} />}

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
