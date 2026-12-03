/** Salle de classe, apprenant : leçons, rendus, progression. */
import { validate } from "@/shared/validation";
import { checkSubmission, gradeQuiz, isLate, lessonProgress, nextCertificateNumber } from "@/domains/academy";
import { submissionSchema, type ClassroomDTO, type SubmissionDTO } from "../../../../contract/domains/classroom";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { academySetting, hideAnswers, learnerEnrollment, lessonIds, passingPercent, store } from "./shared";

export const studentRoutes: MockRoute[] = [
  /* ===== Apprenant ===== */
  {
    method: "GET",
    path: "/api/classroom/:courseId",
    auth: "user",
    handler: (ctx) => {
      const course = ctx.db.courses.find((c) => c.id === ctx.params.courseId);
      if (!course) return fail(404, "Formation introuvable.");
      const access = learnerEnrollment(ctx, course.id);
      if ("error" in access) return access.error;
      const e = access.enrollment;
      const st = store(ctx.db);
      const mySubs = st.submissions.filter((s) => s.courseId === course.id && s.userId === ctx.user!.id);
      const classroom: ClassroomDTO = {
        course: {
          id: course.id,
          title: course.title,
          instructorName: course.instructorName,
          category: course.category,
        },
        modules: st.modules[course.id] || [],
        completedLessonIds: st.progress[e.id] || [],
        progressPercent: e.progressPercent,
        sessions: st.sessions
          .filter((s) => s.courseId === course.id)
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
        assignments: st.assignments
          .filter((a) => a.courseId === course.id)
          .map((a) => {
            const mySubmission = mySubs.find((s) => s.assignmentId === a.id);
            // Bonnes réponses visibles seulement une fois le quiz passé
            return { ...(mySubmission ? a : hideAnswers(a)), mySubmission };
          }),
        passingPercent: passingPercent(ctx.db),
        certificateId: e.certificateId,
      };
      return ok({ classroom });
    },
  },
  {
    method: "POST",
    path: "/api/classroom/:courseId/lessons/:lessonId/complete",
    auth: "user",
    handler: (ctx) => {
      const access = learnerEnrollment(ctx, ctx.params.courseId);
      if ("error" in access) return access.error;
      const e = access.enrollment;
      const st = store(ctx.db);
      const ids = lessonIds(st.modules[e.courseId] || []);
      if (!ids.includes(ctx.params.lessonId)) return fail(404, "Leçon introuvable.");
      const done = new Set(st.progress[e.id] || []);
      done.add(ctx.params.lessonId);
      st.progress[e.id] = [...done];
      // La progression ne diminue jamais (une progression saisie par le formateur reste acquise)
      e.progressPercent = Math.max(e.progressPercent, lessonProgress(done.size, ids.length));
      if (
        e.progressPercent >= 100 &&
        !e.certificateId &&
        academySetting(ctx.db, "autoIssueCertificatesOn100Percent", true)
      ) {
        e.certificateId = nextCertificateNumber(ctx.db.enrollments.map((x) => x.certificateId));
        e.certificateIssuedAt = new Date().toISOString();
        e.certificateMention = "Formation validée";
        audit(ctx.user!.id, "CERTIFICATE_ISSUED", e.certificateId, `${e.id} (automatique)`);
      }
      commit();
      return ok({
        progressPercent: e.progressPercent,
        completedLessonIds: st.progress[e.id],
        certificateId: e.certificateId,
      });
    },
  },
  {
    method: "POST",
    path: "/api/classroom/assignments/:id/submit",
    auth: "user",
    handler: (ctx) => {
      const st = store(ctx.db);
      const a = st.assignments.find((x) => x.id === ctx.params.id);
      if (!a) return fail(404, "Travail introuvable.");
      const access = learnerEnrollment(ctx, a.courseId);
      if ("error" in access) return access.error;
      const v = validate(submissionSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Rendu invalide.", { fieldErrors: v.errors });
      const existing = st.submissions.find((s) => s.assignmentId === a.id && s.userId === ctx.user!.id);
      const answers = v.data.quizAnswers || [];
      const refused = checkSubmission({
        kind: a.kind,
        alreadySubmitted: !!existing,
        graded: existing?.status === "CORRIGE",
        hasContent: !!(v.data.answerText?.trim() || v.data.link),
        quizComplete: a.kind === "QUIZ" && answers.length === (a.questions?.length || 0),
      });
      if (refused) return fail(existing ? 409 : 400, refused);
      const now = new Date().toISOString();
      const sub: SubmissionDTO = existing || {
        id: newId("RND"),
        assignmentId: a.id,
        courseId: a.courseId,
        userId: ctx.user!.id,
        studentName: ctx.user!.fullName,
        submittedAt: now,
        late: false,
        status: "RENDU",
        maxScore: a.maxScore,
      };
      sub.answerText = v.data.answerText || undefined;
      sub.link = v.data.link || undefined;
      sub.submittedAt = now;
      sub.late = isLate(now, a.dueAt);
      if (a.kind === "QUIZ") {
        const result = gradeQuiz(
          answers,
          (a.questions || []).map((q) => q.correctIndex ?? -1),
          passingPercent(ctx.db),
          a.maxScore,
        );
        sub.quizAnswers = answers;
        sub.score = result.score;
        sub.status = "CORRIGE";
        sub.autoGraded = true;
        sub.gradedAt = now;
        sub.feedback = `${result.correct} bonne${result.correct > 1 ? "s" : ""} réponse${result.correct > 1 ? "s" : ""} sur ${result.total} (${result.percent} %) — ${result.passed ? "réussi" : `seuil de réussite : ${passingPercent(ctx.db)} %`}.`;
      }
      if (!existing) st.submissions.push(sub);
      audit(ctx.user!.id, "ASSIGNMENT_SUBMITTED", sub.id, a.title);
      commit();
      return ok({ submission: sub }, existing ? 200 : 201);
    },
  },
];
