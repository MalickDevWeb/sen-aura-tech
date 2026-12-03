/** Salle de classe : rendu d un devoir ou d un quiz. */
import React, { useEffect, useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button, Dialog, Input, Notice, Textarea } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { ASSIGNMENT_KIND_LABELS } from "@/domains/academy";
import { submissionSchema, type SubmissionDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { fmtDateTime } from "../../utils";
import { Assignment } from "./LessonView";

/** Rendre un devoir / exercice, ou passer un quiz */
export const AssignmentDialog: React.FC<{
  a: Assignment | null;
  passingPercent: number;
  onClose: () => void;
  onDone: (s: SubmissionDTO) => void;
}> = ({ a, passingPercent, onClose, onDone }) => {
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(submissionSchema);

  useEffect(() => {
    setText(a?.mySubmission?.answerText || "");
    setLink(a?.mySubmission?.link || "");
    setAnswers(a?.mySubmission?.quizAnswers || []);
    setError("");
  }, [a?.id, a?.mySubmission]);

  if (!a) return null;
  const sub = a.mySubmission;
  const locked = a.kind === "QUIZ" ? !!sub : sub?.status === "CORRIGE";

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const values = a.kind === "QUIZ" ? { quizAnswers: answers } : { answerText: text || undefined, link: link || "" };
    void submit(values, async (data) => {
      if (a.kind === "QUIZ" && answers.filter((x) => x !== undefined).length < (a.questions?.length || 0)) {
        setError("Répondez à toutes les questions avant de valider.");
        return;
      }
      setSending(true);
      const res = await classroomApi.submit(a.id, data);
      setSending(false);
      if (!res.ok || !res.data) {
        setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
        setError(res.error || "Rendu impossible.");
        return;
      }
      onDone(res.data.submission);
    });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={a.title}
      description={`${ASSIGNMENT_KIND_LABELS[a.kind]} · noté sur ${a.maxScore}${a.dueAt ? ` · à rendre avant le ${fmtDateTime(a.dueAt)}` : ""}`}
    >
      <form onSubmit={send} noValidate className="space-y-4">
        <p className="whitespace-pre-line rounded-2xl bg-ink-50 p-4 text-[14px] leading-relaxed text-navy-900">
          {a.instructions}
        </p>

        {sub?.status === "CORRIGE" && (
          <Notice tone="success">
            Note :{" "}
            <strong>
              {sub.score} / {sub.maxScore}
            </strong>
            {sub.feedback ? ` — ${sub.feedback}` : ""}
          </Notice>
        )}

        {a.kind === "QUIZ" ? (
          <ol className="space-y-4">
            {(a.questions || []).map((q, qi) => (
              <li key={q.id}>
                <fieldset>
                  <legend className="mb-2 text-[14.5px] font-bold text-navy-900">
                    {qi + 1}. {q.text}
                  </legend>
                  <div className="space-y-1.5">
                    {q.options.map((o, oi) => {
                      const chosen = answers[qi] === oi;
                      const correct = locked && q.correctIndex === oi;
                      const wrong = locked && chosen && q.correctIndex !== oi;
                      return (
                        <label
                          key={oi}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-[14px] ${correct ? "border-success-500 bg-success-500/10" : wrong ? "border-danger-500 bg-danger-500/10" : chosen ? "border-navy-900 bg-navy-50" : "border-ink-200 hover:bg-ink-50"}`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={chosen}
                            disabled={locked}
                            onChange={() => setAnswers((x) => Object.assign([...x], { [qi]: oi }))}
                            className="h-4 w-4 accent-gold-500"
                          />
                          <span className="text-navy-900">{o}</span>
                          {correct && (
                            <CheckCircle2 className="ml-auto h-4 w-4 text-success-500" aria-label="Bonne réponse" />
                          )}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </li>
            ))}
            {!locked && (
              <p className="text-[12.5px] text-ink-600">Une seule tentative. Seuil de réussite : {passingPercent} %.</p>
            )}
          </ol>
        ) : (
          <>
            <Textarea
              label="Votre réponse"
              name="answerText"
              rows={6}
              maxLength={6000}
              disabled={locked}
              value={text}
              error={errors.answerText}
              onChange={(e) => {
                setText(e.target.value);
                clearError("answerText");
              }}
            />
            <Input
              label="Lien vers votre travail (facultatif)"
              name="link"
              placeholder="https://github.com/…, Google Drive…"
              disabled={locked}
              value={link}
              error={errors.link}
              onChange={(e) => {
                setLink(e.target.value);
                clearError("link");
              }}
            />
          </>
        )}

        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          {!locked && (
            <Button type="submit" variant="secondary" loading={sending} icon={<Send className="h-4 w-4" />}>
              {a.kind === "QUIZ" ? "Valider mes réponses" : sub ? "Mettre à jour mon rendu" : "Rendre mon travail"}
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
};
