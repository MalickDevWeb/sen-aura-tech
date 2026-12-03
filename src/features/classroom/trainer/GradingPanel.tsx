/** Formateur : rendus des apprenants (à corriger d'abord), note sur le barème et appréciation. */
import React, { useState } from "react";
import { CheckCircle2, ExternalLink, PenLine } from "lucide-react";
import { Badge, Button, Card, CardHeader, Chips, Dialog, EmptyState, Input, Notice, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { ASSIGNMENT_KIND_LABELS } from "@/domains/academy";
import { gradeSchema, type AssignmentDTO, type SubmissionDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { fmtDateTime } from "../utils";

export const GradingPanel: React.FC<{
  assignments: AssignmentDTO[];
  submissions: SubmissionDTO[];
  onChange: (s: SubmissionDTO[]) => void;
}> = ({ assignments, submissions, onChange }) => {
  const [filter, setFilter] = useState<"todo" | "all">("todo");
  const [current, setCurrent] = useState<SubmissionDTO | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(gradeSchema);

  const list = submissions.filter((s) => filter === "all" || s.status === "RENDU");
  const assignment = (id: string) => assignments.find((a) => a.id === id);

  const open = (s: SubmissionDTO) => {
    setCurrent(s);
    setScore(s.score !== undefined ? String(s.score) : "");
    setFeedback(s.feedback || "");
    setError("");
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return;
    void submit({ score, feedback: feedback || undefined }, async (data) => {
      if (data.score > current.maxScore) {
        setServerErrors({ score: `La note doit être comprise entre 0 et ${current.maxScore}.` });
        return;
      }
      setSaving(true);
      const res = await classroomApi.grade(current.id, data);
      setSaving(false);
      if (!res.ok || !res.data) {
        setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
        setError(res.error || "Correction non enregistrée.");
        return;
      }
      onChange(submissions.map((x) => (x.id === res.data!.submission.id ? res.data!.submission : x)));
      setCurrent(null);
    });
  };

  return (
    <Card>
      <CardHeader
        title="Corrections"
        action={
          <Chips
            items={[
              { id: "todo", label: `À corriger (${submissions.filter((s) => s.status === "RENDU").length})` },
              { id: "all", label: "Tous les rendus" },
            ]}
            value={filter}
            onChange={(v) => setFilter(v as "todo" | "all")}
          />
        }
      />
      {list.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5" />}
          title={filter === "todo" ? "Rien à corriger" : "Aucun rendu pour le moment"}
          text="Les travaux rendus par vos apprenants apparaîtront ici."
        />
      ) : (
        <ul className="divide-y divide-ink-100">
          {list.map((s) => {
            const a = assignment(s.assignmentId);
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                    {s.studentName}
                    {s.late && <Badge tone="warning">En retard</Badge>}
                    {s.status === "CORRIGE" ? (
                      <Badge tone="success">
                        {s.score} / {s.maxScore}
                      </Badge>
                    ) : (
                      <Badge tone="gold">À corriger</Badge>
                    )}
                  </span>
                  <span className="block text-[12.5px] text-ink-600">
                    {a ? `${ASSIGNMENT_KIND_LABELS[a.kind]} : ${a.title}` : "Travail"} · rendu{" "}
                    {fmtDateTime(s.submittedAt)}
                    {s.autoGraded ? " · corrigé automatiquement" : ""}
                  </span>
                </span>
                {!s.autoGraded && (
                  <Button
                    size="sm"
                    variant={s.status === "RENDU" ? "secondary" : "outline"}
                    icon={<PenLine className="h-4 w-4" />}
                    onClick={() => open(s)}
                  >
                    {s.status === "RENDU" ? "Corriger" : "Modifier la note"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={!!current}
        onClose={() => setCurrent(null)}
        size="lg"
        title={current ? `Copie de ${current.studentName}` : ""}
        description={current ? assignment(current.assignmentId)?.title : undefined}
      >
        {current && (
          <form onSubmit={save} noValidate className="space-y-4">
            {current.answerText && (
              <p className="whitespace-pre-line rounded-2xl bg-ink-50 p-4 text-[14px] leading-relaxed text-navy-900">
                {current.answerText}
              </p>
            )}
            {current.link && (
              <a
                href={current.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 underline"
              >
                Ouvrir le travail rendu <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <Input
                label={`Note sur ${current.maxScore}`}
                name="score"
                type="number"
                min={0}
                max={current.maxScore}
                step={0.5}
                required
                value={score}
                error={errors.score}
                onChange={(e) => {
                  setScore(e.target.value);
                  clearError("score");
                }}
              />
              <Textarea
                label="Appréciation (facultatif)"
                name="feedback"
                rows={3}
                maxLength={1500}
                value={feedback}
                error={errors.feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </div>
            {error && <Notice tone="error">{error}</Notice>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setCurrent(null)}>
                Annuler
              </Button>
              <Button type="submit" variant="secondary" loading={saving} icon={<CheckCircle2 className="h-4 w-4" />}>
                Enregistrer la note
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </Card>
  );
};
