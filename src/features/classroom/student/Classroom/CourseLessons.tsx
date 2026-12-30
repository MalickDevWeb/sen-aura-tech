/** Onglet « Cours » : programme (modules et leçons) + leçon en cours, « Marquer comme terminée » et « Leçon suivante ». */
import React from "react";
import { CheckCircle2, ChevronRight, Circle, PlayCircle } from "lucide-react";
import { Badge, Button, Card } from "@/shared/ui";
import { RichTextPreview } from "@/shared/components/RichTextEditor";
import type { ClassroomDTO } from "@/services/api/contract/domains/classroom";
import { LessonView } from "./LessonView";

type Lesson = ClassroomDTO["modules"][number]["lessons"][number];

interface CourseLessonsProps {
  modules: ClassroomDTO["modules"];
  current?: Lesson;
  next?: Lesson;
  done: (id: string) => boolean;
  marking: boolean;
  canParticipate: boolean;
  onSelect: (id: string) => void;
  onMarkDone: () => void;
}

const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest}` : `${hours} h`;
};

export const CourseLessons: React.FC<CourseLessonsProps> = ({
  modules,
  current,
  next,
  done,
  marking,
  canParticipate,
  onSelect,
  onMarkDone,
}) => (
  <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
    <nav aria-label="Programme de la formation" className="space-y-4 lg:sticky lg:top-24 lg:self-start">
      {modules.map((m, mi) => (
        <div key={m.id}>
          {m.imageUrl && (
            <img src={m.imageUrl} alt="" className="mb-2 aspect-video w-full rounded-xl object-cover" loading="lazy" />
          )}
          <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-ink-500">
            Module {mi + 1} · {m.title}
          </p>
          <p className="mb-2 text-[11.5px] text-ink-500">
            {m.lessons.length} leçon{m.lessons.length > 1 ? "s" : ""} ·{" "}
            {formatDuration(m.lessons.reduce((total, lesson) => total + (lesson.durationMin || 0), 0))} estimées
          </p>
          {(m.description || m.objectives || m.prerequisites) && (
            <details className="mb-2 rounded-xl border border-ink-200 bg-white p-3">
              <summary className="cursor-pointer text-[12.5px] font-semibold text-navy-900">
                Description & objectifs
              </summary>
              <div className="mt-3 space-y-3">
                {m.description && <RichTextPreview value={m.description} />}
                {m.objectives && (
                  <div>
                    <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-gold-700">Objectifs</p>
                    <RichTextPreview value={m.objectives} />
                  </div>
                )}
                {m.prerequisites && (
                  <div>
                    <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-gold-700">Prérequis</p>
                    <RichTextPreview value={m.prerequisites} />
                  </div>
                )}
              </div>
            </details>
          )}
          <ul className="space-y-1">
            {m.lessons.map((l) => {
              const active = current?.id === l.id;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(l.id)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors ${active ? "bg-navy-900 font-semibold text-on-strong" : "text-navy-900 hover:bg-ink-100"}`}
                  >
                    {done(l.id) ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success-500" aria-label="Terminée" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{l.title}</span>
                    {l.durationMin ? (
                      <span className={`text-[11.5px] ${active ? "text-gold-300" : "text-ink-500"}`}>
                        {l.durationMin} min
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
    {current && (
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <PlayCircle className="h-5 w-5 text-gold-700" aria-hidden="true" />
          <h3 className="min-w-0 flex-1 text-[18px] font-extrabold text-navy-900">{current.title}</h3>
          {done(current.id) && <Badge tone="success">Terminée</Badge>}
        </div>
        <LessonView lesson={current} />
        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-4">
          {canParticipate && !done(current.id) && (
            <Button
              variant="secondary"
              loading={marking}
              icon={<CheckCircle2 className="h-4 w-4" />}
              onClick={onMarkDone}
            >
              Marquer comme terminée
            </Button>
          )}
          {next && (
            <Button variant="outline" icon={<ChevronRight className="h-4 w-4" />} onClick={() => onSelect(next.id)}>
              Leçon suivante
            </Button>
          )}
        </div>
      </Card>
    )}
  </div>
);
