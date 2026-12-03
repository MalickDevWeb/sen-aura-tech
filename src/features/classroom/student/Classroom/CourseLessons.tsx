/** Onglet « Cours » : programme (modules et leçons) + leçon en cours, « Marquer comme terminée » et « Leçon suivante ». */
import React from "react";
import { CheckCircle2, ChevronRight, Circle, PlayCircle } from "lucide-react";
import { Badge, Button, Card } from "@/shared/ui";
import type { ClassroomDTO } from "@/services/api/contract/domains/classroom";
import { LessonView } from "./LessonView";

type Lesson = ClassroomDTO["modules"][number]["lessons"][number];

interface CourseLessonsProps {
  modules: ClassroomDTO["modules"];
  current?: Lesson;
  next?: Lesson;
  done: (id: string) => boolean;
  marking: boolean;
  onSelect: (id: string) => void;
  onMarkDone: () => void;
}

export const CourseLessons: React.FC<CourseLessonsProps> = ({
  modules,
  current,
  next,
  done,
  marking,
  onSelect,
  onMarkDone,
}) => (
  <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
    <nav aria-label="Programme de la formation" className="space-y-4 lg:sticky lg:top-24 lg:self-start">
      {modules.map((m, mi) => (
        <div key={m.id}>
          <p className="mb-1.5 text-[12px] font-bold uppercase tracking-wide text-ink-500">
            Module {mi + 1} · {m.title}
          </p>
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
          {!done(current.id) && (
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
