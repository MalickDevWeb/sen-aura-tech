/** Onglet « Devoirs & quiz » : liste des travaux, état du rendu et note. */
import React from "react";
import { ClipboardList } from "lucide-react";
import { Badge, Button, Card, CardHeader, EmptyState } from "@/shared/ui";
import { ASSIGNMENT_KIND_LABELS } from "@/domains/academy";
import type { ClassroomDTO } from "@/services/api/contract/domains/classroom";
import { fmtDateTime } from "../../utils";
import type { Assignment } from "./LessonView";

export const WorkCard: React.FC<{ assignments: ClassroomDTO["assignments"]; onOpen: (a: Assignment) => void }> = ({
  assignments,
  onOpen,
}) => (
  <Card>
    <CardHeader title="Devoirs, exercices et quiz" />
    {assignments.length === 0 ? (
      <EmptyState
        icon={<ClipboardList className="h-5 w-5" />}
        title="Aucun travail pour le moment"
        text="Les devoirs et quiz de votre formateur apparaîtront ici."
      />
    ) : (
      <ul className="divide-y divide-ink-100">
        {assignments.map((a) => {
          const s = a.mySubmission;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                  {a.title} <Badge tone={a.kind === "QUIZ" ? "info" : "gold"}>{ASSIGNMENT_KIND_LABELS[a.kind]}</Badge>
                  {s?.status === "CORRIGE" ? (
                    <Badge tone="success">
                      {s.score} / {s.maxScore}
                    </Badge>
                  ) : s ? (
                    <Badge tone="neutral">Rendu, en correction</Badge>
                  ) : null}
                </span>
                <span className="block text-[12.5px] text-ink-600">
                  {a.dueAt ? `À rendre avant le ${fmtDateTime(a.dueAt)}` : "Sans date limite"}
                </span>
              </span>
              <Button size="sm" variant={s ? "outline" : "secondary"} onClick={() => onOpen(a)}>
                {!s
                  ? a.kind === "QUIZ"
                    ? "Passer le quiz"
                    : "Rendre"
                  : s.status === "CORRIGE"
                    ? "Voir la correction"
                    : a.kind === "QUIZ"
                      ? "Voir"
                      : "Modifier mon rendu"}
              </Button>
            </li>
          );
        })}
      </ul>
    )}
  </Card>
);
