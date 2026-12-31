/** Salle de classe de l apprenant. */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Award, BookOpen, ClipboardList, Video } from "lucide-react";
import { Notice, Tabs } from "@/shared/ui";
import { sessionState } from "@/domains/academy";
import { type ClassroomDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { AssignmentDialog } from "./AssignmentDialog";
import type { Assignment } from "./LessonView";
import { CourseLessons } from "./CourseLessons";
import { SessionsCard } from "./SessionsCard";
import { WorkCard } from "./WorkCard";
import { EmptyCourseProgram, ModuleScheduleNotice } from "./ModuleScheduleNotice";

export const Classroom: React.FC<{ courseId: string; onBack: () => void }> = ({ courseId, onBack }) => {
  const [data, setData] = useState<ClassroomDTO | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"course" | "sessions" | "work">("course");
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [working, setWorking] = useState<Assignment | null>(null);
  const [marking, setMarking] = useState(false);
  const [actionError, setActionError] = useState("");
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    const res = await classroomApi.classroom(courseId);
    if (res.ok && res.data) {
      setData(res.data.classroom);
      setError("");
    } else setError(res.error || "Salle de classe indisponible.");
  }, [courseId]);
  useEffect(() => {
    void load();
    const t = setInterval(() => tick((n) => n + 1), 60_000); // états des séances (salle ouverte…)
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => {
    if (!data) return;
    const now = Date.now();
    const prochainChangement = [
      data.course.canParticipate ? undefined : data.course.startAt,
      data.course.nextModuleOpensAt,
    ]
      .filter((date): date is string => !!date)
      .map(Date.parse)
      .filter((date) => date > now)
      .sort((a, b) => a - b)[0];
    if (!prochainChangement) return;
    const timer = setTimeout(() => void load(), Math.max(prochainChangement - now + 50, 1000));
    return () => clearTimeout(timer);
  }, [data?.course.canParticipate, data?.course.startAt, data?.course.nextModuleOpensAt, load]);
  useEffect(() => {
    if (data && !data.course.canParticipate && tab === "work") setTab("course");
  }, [data?.course.canParticipate, tab]);

  const lessons = useMemo(() => data?.modules.flatMap((m) => m.lessons) ?? [], [data]);
  const current =
    lessons.find((l) => l.id === lessonId) ||
    lessons.find((l) => !data?.completedLessonIds.includes(l.id)) ||
    lessons[0];
  const done = (id: string) => !!data?.completedLessonIds.includes(id);
  const next = current ? lessons[lessons.findIndex((l) => l.id === current.id) + 1] : undefined;

  const markDone = async () => {
    if (!current || !data) return;
    setMarking(true);
    const res = await classroomApi.completeLesson(courseId, current.id);
    setMarking(false);
    if (res.ok && res.data) {
      setActionError("");
      setData({
        ...data,
        progressPercent: res.data.progressPercent,
        completedLessonIds: res.data.completedLessonIds,
        certificateId: res.data.certificateId || data.certificateId,
      });
      if (next) setLessonId(next.id);
    } else setActionError(res.error || "La leçon n'a pas pu être terminée.");
  };

  if (error)
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Mes formations
        </button>
        <Notice tone="error">{error}</Notice>
      </div>
    );
  if (!data) return <p className="text-[14px] text-ink-500">Ouverture de la salle de classe…</p>;

  const upcoming = data.sessions.filter((s) => sessionState(s.startsAt, s.durationMin) !== "TERMINEE");
  const pendingWork = data.assignments.filter((a) => !a.mySubmission).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Mes formations
          </button>
          <h2 className="mt-2 font-display text-[24px] font-extrabold text-navy-900">{data.course.title}</h2>
          <p className="text-[14px] text-ink-600">Formateur : {data.course.instructorName}</p>
          {!data.course.canParticipate && data.course.startAt && (
            <p className="mt-1 text-[13px] font-semibold text-gold-700">
              Lecture seule jusqu’au démarrage de la formation ({new Date(data.course.startAt).toLocaleDateString()}).
            </p>
          )}
          {data.course.nextModuleOpensAt && <ModuleScheduleNotice opensAt={data.course.nextModuleOpensAt} />}
          {actionError && <Notice tone="error">{actionError}</Notice>}
        </div>
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-[13px] text-ink-600">
            <span>Progression</span>
            <span className="font-bold text-navy-900">{data.progressPercent} %</span>
          </div>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-ink-200"
            role="progressbar"
            aria-valuenow={data.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progression de la formation"
          >
            <div
              className={`h-full rounded-full ${data.progressPercent >= 100 ? "bg-success-500" : "bg-gold-500"}`}
              style={{ width: `${data.progressPercent}%` }}
            />
          </div>
          {data.certificateId && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-success-500">
              <Award className="h-4 w-4" aria-hidden="true" /> Certificat {data.certificateId} délivré
            </p>
          )}
        </div>
      </div>

      <Tabs
        items={[
          {
            id: "course",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" /> Cours
              </span>
            ),
          },
          {
            id: "sessions",
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Video className="h-4 w-4" /> Séances en direct{upcoming.length ? ` (${upcoming.length})` : ""}
              </span>
            ),
          },
          ...(data.course.canParticipate
            ? [
                {
                  id: "work",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <ClipboardList className="h-4 w-4" /> Devoirs & quiz{pendingWork ? ` (${pendingWork})` : ""}
                    </span>
                  ),
                },
              ]
            : []),
        ]}
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
      />

      {tab === "course" &&
        (lessons.length === 0 ? (
          <EmptyCourseProgram nextModuleOpensAt={data.course.nextModuleOpensAt} />
        ) : (
          <CourseLessons
            modules={data.modules}
            current={current}
            next={next}
            done={done}
            marking={marking}
            canParticipate={data.course.canParticipate}
            onSelect={setLessonId}
            onMarkDone={() => void markDone()}
          />
        ))}

      {tab === "sessions" && <SessionsCard sessions={data.sessions} />}

      {tab === "work" && data.course.canParticipate && <WorkCard assignments={data.assignments} onOpen={setWorking} />}

      {data.course.canParticipate && (
        <AssignmentDialog
          a={working}
          passingPercent={data.passingPercent}
          onClose={() => setWorking(null)}
          onDone={() => {
            void load().then(() => setWorking(null));
          }}
        />
      )}
    </div>
  );
};
