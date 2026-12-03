/** Liste des travaux publiés : type, date limite, rendus et corrections en attente, suppression. */
import React from "react";
import { ClipboardList, Trash2 } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState } from "@/shared/ui";
import { ASSIGNMENT_KIND_LABELS } from "@/domains/academy";
import type { AssignmentDTO, SubmissionDTO } from "@/services/api/contract/domains/classroom";
import { fmtDateTime } from "../../utils";

export const PublishedAssignmentsCard: React.FC<{
  assignments: AssignmentDTO[];
  submissions: SubmissionDTO[];
  onRemove: (a: AssignmentDTO) => void;
}> = ({ assignments, submissions, onRemove }) => (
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
                  {a.title} <Badge tone={a.kind === "QUIZ" ? "info" : "gold"}>{ASSIGNMENT_KIND_LABELS[a.kind]}</Badge>
                </span>
                <span className="block text-[12.5px] text-ink-600">
                  {a.dueAt ? `À rendre avant le ${fmtDateTime(a.dueAt)} · ` : ""}
                  {a.kind === "QUIZ" ? `${a.questions?.length ?? 0} question(s) · ` : ""}
                  Noté sur {a.maxScore} · {subs.length} rendu(s){toGrade ? ` · ${toGrade} à corriger` : ""}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onRemove(a)}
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
);
