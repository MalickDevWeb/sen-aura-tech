/**
 * Faux serveur — Academy, salle de classe (contrat : contract/domains/classroom.ts ; règles : domains/academy).
 * Cloisonnement : un formateur ne gère que SES formations ; un apprenant n'accède qu'aux formations où il est
 * inscrit et à jour de paiement (payé ou gratuit). Les bonnes réponses des quiz ne sont jamais envoyées à
 * l'apprenant avant qu'il ait passé le quiz.
 */
import { validate } from "@/shared/validation";
import {
  checkGrade,
  checkSubmission,
  gradeQuiz,
  hasCourseAccess,
  isLate,
  lessonProgress,
  nextCertificateNumber,
} from "@/domains/academy";
import {
  assignmentCreateSchema,
  gradeSchema,
  modulesSaveSchema,
  sessionCreateSchema,
  submissionSchema,
  type AssignmentDTO,
  type ClassroomDTO,
  type CourseModuleDTO,
  type LiveSessionDTO,
  type StudentFileDTO,
  type SubmissionDTO,
} from "../../../contract/domains/classroom";
import { audit, commit, newId, type MockDbData } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";

/* ---------------- Stockage ---------------- */

interface ClassroomStore {
  modules: Record<string, CourseModuleDTO[]>;
  sessions: LiveSessionDTO[];
  assignments: AssignmentDTO[];
  submissions: SubmissionDTO[];
  /** inscription → leçons terminées */
  progress: Record<string, string[]>;
}
type DbWithClassroom = MockDbData & { classroom?: ClassroomStore };

const H = 3_600_000;
const D = 24 * H;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();

function demoStore(): ClassroomStore {
  const react: CourseModuleDTO[] = [
    {
      id: "MOD-AS1-1",
      title: "Les bases de React",
      lessons: [
        { id: "LEC-AS1-1", title: "Bienvenue et installation de l'environnement", type: "VIDEO", url: "https://www.youtube.com/watch?v=SqcY0GlETPk", durationMin: 12, resources: [{ id: "RES-AS1-1", title: "Guide d'installation (Node.js, VS Code)", url: "https://nodejs.org/fr/download", kind: "LIEN" }] },
        { id: "LEC-AS1-2", title: "Composants et props", type: "TEXTE", content: "Un composant React est une fonction qui renvoie de l'interface.\n\nLes props sont ses paramètres : elles circulent du parent vers l'enfant et ne se modifient pas dans l'enfant.\n\nÀ retenir : un composant = une responsabilité, des noms explicites, des props simples.", durationMin: 15, resources: [] },
        { id: "LEC-AS1-3", title: "État et événements (useState)", type: "VIDEO", url: "https://www.youtube.com/watch?v=O6P86uwfdR0", durationMin: 18, resources: [{ id: "RES-AS1-2", title: "Documentation officielle de useState", url: "https://react.dev/reference/react/useState", kind: "LIEN" }] },
      ],
    },
    {
      id: "MOD-AS1-2",
      title: "Next.js en pratique",
      lessons: [
        { id: "LEC-AS1-4", title: "Pages, routes et mise en page", type: "LIEN", url: "https://nextjs.org/learn", durationMin: 25, resources: [] },
        { id: "LEC-AS1-5", title: "Fiche mémo : bonnes pratiques", type: "PDF", url: "https://www.africau.edu/images/default/sample.pdf", durationMin: 10, resources: [] },
      ],
    },
  ];
  const cyber: CourseModuleDTO[] = [
    {
      id: "MOD-CB1-1",
      title: "Comprendre les menaces",
      lessons: [
        { id: "LEC-CB1-1", title: "Hameçonnage : reconnaître un faux message", type: "TEXTE", content: "Vérifiez toujours l'expéditeur, ne cliquez pas sur un lien inattendu, et ne communiquez jamais un code reçu par SMS.", durationMin: 10, resources: [] },
        { id: "LEC-CB1-2", title: "Mots de passe et double authentification", type: "VIDEO", url: "https://www.youtube.com/watch?v=hGRii5f_uSc", durationMin: 14, resources: [] },
      ],
    },
  ];
  return {
    modules: { "CRS-AS-001": react, "CRS-CB-001": cyber },
    sessions: [
      { id: "SEA-AS1-1", courseId: "CRS-AS-001", title: "Séance en direct : questions-réponses sur les composants", startsAt: at(2 * D + 18 * H - (Date.now() % H)), durationMin: 60, link: "https://meet.google.com/abc-defg-hij", notes: "Préparez vos questions sur les props et l'état." },
      { id: "SEA-AS1-0", courseId: "CRS-AS-001", title: "Lancement de la promotion", startsAt: at(-6 * D), durationMin: 45, link: "https://meet.jit.si/SenAuraAcademyReact" },
      { id: "SEA-CB1-1", courseId: "CRS-CB-001", title: "Atelier : sécuriser la messagerie de l'entreprise", startsAt: at(4 * D), durationMin: 90, link: "https://zoom.us/j/1234567890" },
    ],
    assignments: [
      {
        id: "TRV-AS1-QUIZ",
        courseId: "CRS-AS-001",
        moduleId: "MOD-AS1-1",
        kind: "QUIZ",
        title: "Quiz : les bases de React",
        instructions: "Trois questions pour vérifier les notions du module 1. Une seule tentative.",
        maxScore: 20,
        questions: [
          { id: "Q1", text: "À quoi servent les props ?", options: ["À stocker l'état interne", "À transmettre des données du parent à l'enfant", "À appeler une API"], correctIndex: 1 },
          { id: "Q2", text: "Quel hook gère un état local ?", options: ["useState", "useEffect", "useMemo"], correctIndex: 0 },
          { id: "Q3", text: "Un composant React est…", options: ["une classe CSS", "une fonction qui renvoie de l'interface", "une base de données"], correctIndex: 1 },
        ],
        createdAt: at(-5 * D),
      },
      {
        id: "TRV-AS1-DEV",
        courseId: "CRS-AS-001",
        moduleId: "MOD-AS1-2",
        kind: "DEVOIR",
        title: "Devoir : page d'accueil d'une boutique avec Next.js",
        instructions: "Réalisez une page d'accueil (titre, 3 produits, bouton « Commander »). Envoyez le lien de votre dépôt GitHub ou de votre site en ligne, et expliquez vos choix en quelques lignes.",
        dueAt: at(7 * D),
        maxScore: 20,
        createdAt: at(-2 * D),
      },
      {
        id: "TRV-CB1-EX",
        courseId: "CRS-CB-001",
        moduleId: "MOD-CB1-1",
        kind: "EXERCICE",
        title: "Exercice : analyser un message suspect",
        instructions: "Décrivez trois indices qui montrent qu'un e-mail est un hameçonnage.",
        maxScore: 20,
        createdAt: at(-10 * D),
      },
    ],
    submissions: [
      {
        id: "RND-CB1-1",
        assignmentId: "TRV-CB1-EX",
        courseId: "CRS-CB-001",
        userId: "usr-test-partenaire",
        studentName: "Mariama Diallo",
        answerText: "Adresse de l'expéditeur différente du nom affiché, lien vers un site inconnu, demande urgente de code.",
        submittedAt: at(-8 * D),
        late: false,
        status: "CORRIGE",
        score: 17,
        maxScore: 20,
        feedback: "Très bonne analyse. Pensez aussi aux fautes d'orthographe inhabituelles.",
        gradedAt: at(-7 * D),
      },
    ],
    progress: {},
  };
}

function store(db: MockDbData): ClassroomStore {
  const d = db as DbWithClassroom;
  if (!d.classroom) d.classroom = demoStore();
  return d.classroom;
}

/* ---------------- Accès ---------------- */

const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

function trainerCourse(ctx: MockContext, courseId: string): { course: MockDbData["courses"][number] } | { error: MockResponse } {
  const course = ctx.db.courses.find((c) => c.id === courseId);
  if (!course) return { error: fail(404, "Formation introuvable.") };
  if (!isAdmin(ctx) && course.ownerId !== ctx.user!.id) return { error: fail(403, "Cette formation appartient à un autre formateur.") };
  return { course };
}

/** Inscription de l'apprenant connecté, à jour de paiement. */
function learnerEnrollment(ctx: MockContext, courseId: string) {
  const e = ctx.db.enrollments.find((x) => x.courseId === courseId && x.userId === ctx.user!.id);
  if (!e) return { error: fail(403, "Vous n'êtes pas inscrit à cette formation.") };
  if (!hasCourseAccess(e.paymentStatus ?? "PAYE")) return { error: fail(403, "Votre inscription sera active dès la confirmation de votre paiement.") };
  return { enrollment: e };
}

const academySetting = <T,>(db: MockDbData, key: string, fallback: T): T => {
  const v = (db.config?.site as { academy?: Record<string, unknown> } | null)?.academy?.[key];
  return v === undefined || v === null || v === "" ? fallback : (v as T);
};
const passingPercent = (db: MockDbData) => Number(academySetting(db, "passingScorePercent", 80)) || 80;

const lessonIds = (modules: CourseModuleDTO[]) => modules.flatMap((m) => m.lessons.map((l) => l.id));
/** Quiz sans les bonnes réponses (vue apprenant avant passage). */
const hideAnswers = (a: AssignmentDTO): AssignmentDTO => (a.questions ? { ...a, questions: a.questions.map(({ correctIndex: _hidden, ...q }) => q) } : a);

/* ---------------- Routes ---------------- */

const TRAINER = ["FORMATEUR"] as MockRoute["auth"];

export const classroomRoutes: MockRoute[] = [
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
          sessions: st.sessions.filter((s) => s.courseId === own.course.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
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
          resources: (l.resources || []).map((r) => ({ id: r.id || newId("RES"), title: r.title, url: r.url!, kind: r.kind })),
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
      const v = validate(sessionCreateSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Séance invalide.", { fieldErrors: v.errors });
      const session: LiveSessionDTO = { id: newId("SEA"), courseId: own.course.id, title: v.data.title, startsAt: new Date(v.data.startsAt).toISOString(), durationMin: v.data.durationMin, link: v.data.link.trim(), notes: v.data.notes || undefined };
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
        questions: v.data.kind === "QUIZ" ? (v.data.questions || []).map((q) => ({ id: q.id || newId("Q"), text: q.text, options: q.options, correctIndex: q.correctIndex })) : undefined,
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
      if (st.submissions.some((s) => s.assignmentId === a.id)) return fail(409, "Des apprenants ont déjà rendu ce travail : il ne peut plus être supprimé.");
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
        .sort((a, b) => (a.status === b.status ? b.submittedAt.localeCompare(a.submittedAt) : a.status === "RENDU" ? -1 : 1));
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
        .filter((s) => s.courseId === e.courseId && ((e.userId && s.userId === e.userId) || s.studentName === e.studentName))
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
        averageScore: graded.length ? Math.round((graded.reduce((sum, s) => sum + ((s.score as number) / s.maxScore) * 20, 0) / graded.length) * 10) / 10 : undefined,
      };
      return ok({ file });
    },
  },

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
        course: { id: course.id, title: course.title, instructorName: course.instructorName, category: course.category },
        modules: st.modules[course.id] || [],
        completedLessonIds: st.progress[e.id] || [],
        progressPercent: e.progressPercent,
        sessions: st.sessions.filter((s) => s.courseId === course.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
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
      if (e.progressPercent >= 100 && !e.certificateId && academySetting(ctx.db, "autoIssueCertificatesOn100Percent", true)) {
        e.certificateId = nextCertificateNumber(ctx.db.enrollments.map((x) => x.certificateId));
        e.certificateIssuedAt = new Date().toISOString();
        e.certificateMention = "Formation validée";
        audit(ctx.user!.id, "CERTIFICATE_ISSUED", e.certificateId, `${e.id} (automatique)`);
      }
      commit();
      return ok({ progressPercent: e.progressPercent, completedLessonIds: st.progress[e.id], certificateId: e.certificateId });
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
        const result = gradeQuiz(answers, (a.questions || []).map((q) => q.correctIndex ?? -1), passingPercent(ctx.db), a.maxScore);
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
