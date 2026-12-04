/**
 * Formateur : « studio » d'une formation — programme (modules, leçons, ressources), séances en direct,
 * devoirs / exercices / quiz et corrections, au même endroit.
 */
import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft, BookOpen, ClipboardList, PenLine, Video } from "lucide-react";
import { Notice, Tabs } from "@/shared/ui";
import type { SubmissionDTO, TrainerClassroomDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { ContentEditor } from "./ContentEditor";
import { SessionsPanel } from "./SessionsPanel";
import { AssignmentsPanel } from "./AssignmentsPanel";
import { GradingPanel } from "./GradingPanel";

type StudioTab = "content" | "sessions" | "assignments" | "grading";

export const CourseStudio: React.FC<{ courseId: string; courseTitle: string; onBack: () => void }> = ({
  courseId,
  courseTitle,
  onBack,
}) => {
  const [tab, setTab] = useState<StudioTab>("content");
  const [data, setData] = useState<TrainerClassroomDTO | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionDTO[]>([]);
  const [error, setError] = useState("");
  /** Formation archivée (supprimée alors qu'elle avait des inscrits) : consultable, plus modifiable. */
  const [archived, setArchived] = useState(false);

  const load = useCallback(async () => {
    const [c, s] = await Promise.all([classroomApi.trainerClassroom(courseId), classroomApi.submissions(courseId)]);
    if (c.ok && c.data) setData(c.data.classroom);
    else setError(c.error || "Formation indisponible.");
    if (s.ok && s.data) setSubmissions(s.data.submissions);
  }, [courseId]);
  useEffect(() => {
    void load();
  }, [load]);

  const toGrade = submissions.filter((s) => s.status === "RENDU").length;
  const lessons = data?.modules.reduce((n, m) => n + m.lessons.length, 0) ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Mes formations
        </button>
        <h2 className="mt-2 font-display text-[24px] font-extrabold text-navy-900">{courseTitle}</h2>
        <p className="text-[14px] text-ink-600">
          {data
            ? `${data.modules.length} module(s) · ${lessons} leçon(s) · ${data.sessions.length} séance(s) · ${data.assignments.length} travail(aux)`
            : "Chargement…"}
        </p>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {archived && (
        <Notice tone="warning" title="Formation archivée : lecture seule">
          Elle a des inscrits : ils gardent leur salle de classe et leurs certificats, mais le programme et les séances
          ne peuvent plus être modifiés ni publiés.
        </Notice>
      )}

      <Tabs
        items={[
          {
            id: "content",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" /> Programme
              </span>
            ),
          },
          {
            id: "sessions",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Video className="h-4 w-4" /> Séances en direct
              </span>
            ),
          },
          {
            id: "assignments",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4" /> Devoirs & quiz
              </span>
            ),
          },
          {
            id: "grading",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <PenLine className="h-4 w-4" /> Corrections{toGrade ? ` (${toGrade})` : ""}
              </span>
            ),
          },
        ]}
        value={tab}
        onChange={(v) => setTab(v as StudioTab)}
      />

      {data && tab === "content" && (
        <ContentEditor
          courseId={courseId}
          modules={data.modules}
          onSaved={(modules) => setData({ ...data, modules })}
          readOnly={archived}
          onArchived={() => setArchived(true)}
        />
      )}
      {data && tab === "sessions" && (
        <SessionsPanel
          courseId={courseId}
          sessions={data.sessions}
          onChange={(sessions) => setData({ ...data, sessions })}
          readOnly={archived}
          onArchived={() => setArchived(true)}
        />
      )}
      {data && tab === "assignments" && (
        <AssignmentsPanel
          courseId={courseId}
          modules={data.modules}
          assignments={data.assignments}
          submissions={submissions}
          onChange={(assignments) => setData({ ...data, assignments })}
          onReload={() => void load()}
        />
      )}
      {data && tab === "grading" && (
        <GradingPanel assignments={data.assignments} submissions={submissions} onChange={setSubmissions} />
      )}
    </div>
  );
};
