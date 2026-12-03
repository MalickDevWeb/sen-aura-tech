/** Éditeur des questions d'un quiz : énoncé, réponses (2 à 6) et bonne réponse cochée. */
import React from "react";
import { HelpCircle, Plus, Trash2 } from "lucide-react";
import { Button, Input } from "@/shared/ui";
import { newQuestion, type DraftQuestion } from "./quizDraft";

export const QuizQuestionsEditor: React.FC<{
  questions: DraftQuestion[];
  setQuestions: React.Dispatch<React.SetStateAction<DraftQuestion[]>>;
}> = ({ questions, setQuestions }) => {
  const setQ = (qi: number, patch: Partial<DraftQuestion>) =>
    setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...patch } : q)));

  return (
    <div className="space-y-3 rounded-2xl bg-ink-50 p-4">
      <p className="flex items-center gap-2 text-[13.5px] font-bold text-navy-900">
        <HelpCircle className="h-4 w-4 text-gold-700" aria-hidden="true" /> Questions (cochez la bonne réponse)
      </p>
      {questions.map((q, qi) => (
        <fieldset key={q.key} className="rounded-xl border border-ink-200 bg-white p-3">
          <legend className="px-1 text-[12.5px] font-bold text-ink-600">Question {qi + 1}</legend>
          <Input label="Énoncé" maxLength={300} value={q.text} onChange={(e) => setQ(qi, { text: e.target.value })} />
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
                  onChange={(e) => setQ(qi, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })}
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
                        correctIndex: q.correctIndex >= oi && q.correctIndex > 0 ? q.correctIndex - 1 : q.correctIndex,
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
  );
};
