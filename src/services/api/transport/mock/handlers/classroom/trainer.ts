/** Salle de classe, formateur : programme, séances, devoirs, corrections. */
import { validate } from "@/shared/validation";
import { checkGrade } from "@/domains/academy";
import {
  assignmentCreateSchema,
  gradeSchema,
  modulesSaveSchema,
  sessionCreateSchema,
  type AssignmentDTO,
  type CourseModuleDTO,
  type LiveSessionDTO,
  type StudentFileDTO,
} from "../../../../contract/domains/classroom";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { TRAINER, lessonIds, store, trainerCourse } from "./shared";
import { COURSE_ARCHIVED, isArchived } from "../academy/course-state";

export const trainerRoutes: MockRoute[] = [
  /* ===== Formateur ===== */
  {
    method: "GET",
    path: "/api/trainer/courses/:id/classroom",
    auth: TRAINER,
    handler: (ctx) => {
      const own = trainerCourse(ctx, ctx.params.id);
      if ("error" in own) return own.error;
      const st = store(ctx.db);
      return ok({
        classroom: {
          modules: st.modules[own.course.id] || [],
          sessions: st.sessions
            .filter((s) => s.courseId === own.course.id)
            .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
          assignments: st.assignments.filter((a) => a.courseId === own.course.id),
        },
      });
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/courses/:id/modules",
    auth: TRAINER,
    handler: (ctx) => {
      const own = trainerCourse(ctx, ctx.params.id);
      if ("error" in own) return own.error;
      if (isArchived(own.course)) return fail(409, COURSE_ARCHIVED);
      const v = validate(modulesSaveSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Structure invalide.", { fieldErrors: v.errors });
      const modules: CourseModuleDTO[] = v.data.modules.map((m) => ({
        id: m.id || newId("MOD"),
        title: m.title,
        lessons: m.lessons.map((l) => ({
          id: l.id || newId("LEC"),
          title: l.title,
          type: l.type,
          url: l.url || undefined,
          content: l.content || undefined,
          durationMin: l.durationMin,
          resources: (l.resources || []).map((r) => ({
            id: r.id || newId("RES"),
            title: r.title,
            url: r.url!,
            kind: r.kind,
          })),
        })),
      }));
      const st = store(ctx.db);
      st.modules[own.course.id] = modules;
      // Leçons supprimées : retirées des progressions
      const valid = new Set(lessonIds(modules));
      for (const e of ctx.db.enrollments.filter((x) => x.courseId === own.course.id)) {
        if (st.progress[e.id]) st.progress[e.id] = st.progress[e.id].filter((id) => valid.has(id));
      }
      own.course.lessonsCount = valid.size;
      audit(ctx.user!.id, "COURSE_STRUCTURE_UPDATED", own.course.id, `${modules.length} modules, ${valid.size} leçons`);
      commit();
      return ok({ modules });
    },
  },
  {
    method: "POST",
    path: "/api/trainer/courses/:id/sessions",
    auth: TRAINER,
    handler: (ctx) => {
      const own = trainerCourse(ctx, ctx.params.id);
      if ("error" in own) return own.error;
      if (isArchived(own.course)) return fail(409, COURSE_ARCHIVED);
      const v = validate(sessionCreateSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Séance invalide.", { fieldErrors: v.errors });
      const session: LiveSessionDTO = {
        id: newId("SEA"),
        courseId: own.course.id,
        title: v.data.title,
        startsAt: new Date(v.data.startsAt).toISOString(),
        durationMin: v.data.durationMin,
        link: v.data.link.trim(),
        notes: v.data.notes || undefined,
      };
      store(ctx.db).sessions.push(session);
      audit(ctx.user!.id, "LIVE_SESSION_CREATED", session.id, own.course.title);
      commit();
      return ok({ session }, 201);
    },
  },
  {
    method: "DELETE",
    path: "/api/trainer/sessions/:id",
    auth: TRAINER,
    handler: (ctx) => {
      const st = store(ctx.db);
      const session = st.sessions.find((s) => s.id === ctx.params.id);
      if (!session) return fail(404, "Séance introuvable.");
      const own = trainerCourse(ctx, session.courseId);
      if ("error" in own) return own.error;
      st.sessions = st.sessions.filter((s) => s.id !== session.id);
      audit(ctx.user!.id, "LIVE_SESSION_DELETED", session.id);
      commit();
      return ok({ id: session.id });
    },
  },
  {
    method: "POST",
    path: "/api/trainer/courses/:id/assignments",
    auth: TRAINER,
    handler: (ctx) => {
      const own = trainerCourse(ctx, ctx.params.id);
      if ("error" in own) return own.error;
      const v = validate(assignmentCreateSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Travail invalide.", { fieldErrors: v.errors });
      const assignment: AssignmentDTO = {
        id: newId("TRV"),
        courseId: own.course.id,
        moduleId: v.data.moduleId || undefined,
        kind: v.data.kind,
        title: v.data.title,
        instructions: v.data.instructions,
        dueAt: v.data.dueAt ? new Date(v.data.dueAt).toISOString() : undefined,
        maxScore: v.data.maxScore ?? 20,
        questions:
          v.data.kind === "QUIZ"
            ? (v.data.questions || []).map((q) => ({
                id: q.id || newId("Q"),
                text: q.text,
                options: q.options,
                correctIndex: q.correctIndex,
              }))
            : undefined,
        createdAt: new Date().toISOString(),
      };
      store(ctx.db).assignments.push(assignment);
      audit(ctx.user!.id, "ASSIGNMENT_CREATED", assignment.id, `${assignment.kind} · ${own.course.title}`);
      commit();
      return ok({ assignment }, 201);
    },
  },
  {
    method: "DELETE",
    path: "/api/trainer/assignments/:id",
    auth: TRAINER,
    handler: (ctx) => {
      const st = store(ctx.db);
      const a = st.assignments.find((x) => x.id === ctx.params.id);
      if (!a) return fail(404, "Travail introuvable.");
      const own = trainerCourse(ctx, a.courseId);
      if ("error" in own) return own.error;
      if (st.submissions.some((s) => s.assignmentId === a.id))
        return fail(409, "Des apprenants ont déjà rendu ce travail : il ne peut plus être supprimé.");
      st.assignments = st.assignments.filter((x) => x.id !== a.id);
      audit(ctx.user!.id, "ASSIGNMENT_DELETED", a.id);
      commit();
      return ok({ id: a.id });
    },
  },
  {
    method: "GET",
    path: "/api/trainer/courses/:id/submissions",
    auth: TRAINER,
    handler: (ctx) => {
      const own = trainerCourse(ctx, ctx.params.id);
      if ("error" in own) return own.error;
      const list = store(ctx.db)
        .submissions.filter((s) => s.courseId === own.course.id)
        .sort((a, b) =>
          a.status === b.status ? b.submittedAt.localeCompare(a.submittedAt) : a.status === "RENDU" ? -1 : 1,
        );
      return ok({ submissions: list });
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/submissions/:id/grade",
    auth: TRAINER,
    handler: (ctx) => {
      const st = store(ctx.db);
      const sub = st.submissions.find((s) => s.id === ctx.params.id);
      if (!sub) return fail(404, "Rendu introuvable.");
      const own = trainerCourse(ctx, sub.courseId);
      if ("error" in own) return own.error;
      const v = validate(gradeSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Note invalide.", { fieldErrors: v.errors });
      const refused = checkGrade(v.data.score, sub.maxScore);
      if (refused) return fail(400, refused, { fieldErrors: { score: refused } });
      sub.score = Math.round(v.data.score * 2) / 2;
      sub.feedback = v.data.feedback || undefined;
      sub.status = "CORRIGE";
      sub.gradedAt = new Date().toISOString();
      audit(ctx.user!.id, "SUBMISSION_GRADED", sub.id, `${sub.score}/${sub.maxScore}`);
      commit();
      return ok({ submission: sub });
    },
  },
  {
    method: "GET",
    path: "/api/trainer/enrollments/:id/file",
    auth: TRAINER,
    handler: (ctx) => {
      const e = ctx.db.enrollments.find((x) => x.id === ctx.params.id);
      if (!e) return fail(404, "Inscription introuvable.");
      const own = trainerCourse(ctx, e.courseId);
      if ("error" in own) return own.error;
      const st = store(ctx.db);
      const user = e.userId ? ctx.db.users.find((u) => u.id === e.userId) : undefined;
      const total = lessonIds(st.modules[e.courseId] || []).length;
      const subs = st.submissions
        .filter(
          (s) => s.courseId === e.courseId && ((e.userId && s.userId === e.userId) || s.studentName === e.studentName),
        )
        .map((s) => {
          const a = st.assignments.find((x) => x.id === s.assignmentId);
          return { ...s, assignmentTitle: a?.title || "Travail", kind: a?.kind || "DEVOIR" };
        });
      const graded = subs.filter((s) => s.status === "CORRIGE" && typeof s.score === "number");
      const file: StudentFileDTO = {
        enrollmentId: e.id,
        courseId: e.courseId,
        courseTitle: own.course.title,
        name: e.studentName,
        phone: user?.phone,
        email: user?.email || undefined,
        region: user?.region,
        enrolledAt: e.createdAt,
        paymentStatus: e.paymentStatus ?? "PAYE",
        progressPercent: e.progressPercent,
        completedLessons: (st.progress[e.id] || []).length,
        totalLessons: total,
        certificateId: e.certificateId,
        submissions: subs,
        averageScore: graded.length
          ? Math.round(
              (graded.reduce((sum, s) => sum + ((s.score as number) / s.maxScore) * 20, 0) / graded.length) * 10,
            ) / 10
          : undefined,
      };
      return ok({ file });
    },
  },
];
