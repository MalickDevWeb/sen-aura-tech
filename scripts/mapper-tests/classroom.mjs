/** Salle de classe Academy (mappers/classroom.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout, same } from "./_harness.mjs";

const cl = await jiti.import("@/services/api/mappers/classroom.ts");

/* ---------------- Réponses « Rust / Postgres » ---------------- */
const rustClassroom = {
  course: { id: "CRS-9", title: "React", instructor: "Aminata Sy", category: null },
  modules: [
    {
      id: "m1",
      title: "Bases",
      lessons: [
        {
          id: "l1",
          title: "Intro",
          type: "video",
          url: "https://x/v.mp4",
          duration_min: "12",
          resources: [
            { id: "r1", title: "Support", url: "https://x/s.pdf", kind: "pdf" },
            { id: "r2", title: "?", url: "https://x", kind: "zip" },
          ],
        },
        { id: "l2", title: "?", type: "slides" },
      ],
    },
  ],
  completed_lesson_ids: ["l1", 2],
  progress_percent: "50",
  sessions: [
    {
      id: "s1",
      course_id: "CRS-9",
      title: "Live",
      starts_at: "2026-12-10T18:00:00Z",
      duration_min: "60",
      link: "https://meet.google.com/abc-defg-hij",
    },
  ],
  assignments: [
    {
      id: "a1",
      course_id: "CRS-9",
      module_id: null,
      kind: "quiz",
      title: "Quiz",
      instructions: "…",
      due_at: null,
      max_score: "20",
      created_at: "2026-12-01T00:00:00Z",
      questions: [{ id: "q1", text: "?", options: ["A", "B"], correct_index: null }],
      my_submission: {
        id: "sub1",
        assignment_id: "a1",
        course_id: "CRS-9",
        user_id: "u1",
        student_name: "Awa",
        quiz_answers: ["1", 0, "x"],
        submitted_at: "2026-12-02T00:00:00Z",
        late: "false",
        status: "corrige",
        score: "15.5",
        max_score: "20",
        auto_graded: 1,
      },
    },
  ],
  passing_percent: null,
};
const room = cl.toClassroom(rustClassroom);
check(
  room.course.instructorName === "Aminata Sy" &&
    room.progressPercent === 50 &&
    same(room.completedLessonIds, ["l1", "2"]),
  "salle : snake_case, progression en texte",
);
const lesson = room.modules[0].lessons[0];
check(
  lesson.type === "VIDEO" && lesson.durationMin === 12 && lesson.resources[0].kind === "PDF",
  "leçon : type et ressource (casse corrigée), durée en texte",
);
check(
  lesson.resources[1].kind === "LIEN" &&
    room.modules[0].lessons[1].type === "LIEN" &&
    same(room.modules[0].lessons[1].resources, []),
  "leçon / ressource de type inconnu → LIEN",
);
check(
  room.sessions[0].durationMin === 60 && room.sessions[0].startsAt === "2026-12-10T18:00:00Z",
  "séance : durée, début",
);
const a = room.assignments[0];
check(
  a.kind === "QUIZ" && a.maxScore === 20 && a.questions[0].correctIndex === undefined && a.dueAt === undefined,
  "quiz : type, barème, bonne réponse absente côté apprenant",
);
check(
  a.mySubmission.status === "CORRIGE" &&
    a.mySubmission.score === 15.5 &&
    same(a.mySubmission.quizAnswers, [1, 0]) &&
    a.mySubmission.late === false &&
    a.mySubmission.autoGraded === true,
  "rendu : note, réponses du quiz (texte → nombres), booléens",
);
check(room.passingPercent === 80, "seuil de réussite absent → 80 % (réglage par défaut de l'Academy)");
check(
  cl.toSubmission({ id: "s", status: "graded??" }).status === "RENDU" &&
    cl.toAssignment({ id: "a", kind: "projet" }).kind === "DEVOIR",
  "statut de rendu inconnu → RENDU (jamais une fausse correction), type inconnu → DEVOIR",
);
const file = cl.toStudentFile({
  enrollment_id: "E1",
  course_id: "C",
  course_title: "T",
  student_name: "Awa",
  created_at: "2026-11-01",
  payment_status: null,
  progress_percent: "100",
  completed_lessons: "4",
  total_lessons: "4",
  average_score: "14.5",
  submissions: [{ id: "s", assignment_title: "Devoir 1", kind: "devoir", status: "rendu" }],
});
check(
  file.name === "Awa" &&
    file.enrolledAt === "2026-11-01" &&
    file.paymentStatus === "EN_ATTENTE" &&
    file.averageScore === 14.5 &&
    file.submissions[0].kind === "DEVOIR",
  "fiche apprenant : alias studentName / createdAt, paiement absent → EN_ATTENTE",
);

/* ---------------- Faux serveur : contenu créé par le formateur, rendu par l'apprenant ---------------- */
const COURSE = "CRS-AS-002"; // formation d'Aminata Sy (771000005), suivie par le client de test (771000001)
await login("771000005", "5555");
await call("PUT", `/api/trainer/courses/${COURSE}/modules`, {
  modules: [
    {
      title: "Premiers pas",
      lessons: [
        {
          title: "Installer Python",
          type: "VIDEO",
          url: "https://www.youtube.com/watch?v=abcdefghijk",
          durationMin: 12,
          resources: [{ title: "Mémo", url: "https://x.example/memo.pdf", kind: "PDF" }],
        },
        { title: "Lire un CSV", type: "TEXTE", content: "Pandas lit un CSV avec read_csv.", resources: [] },
      ],
    },
  ],
});
const startsAt = new Date(Date.now() + 7 * 864e5).toISOString();
await call("POST", `/api/trainer/courses/${COURSE}/sessions`, {
  title: "Questions / réponses",
  startsAt,
  durationMin: 60,
  link: "https://meet.google.com/abc-defg-hij",
});
const quiz = (
  await call("POST", `/api/trainer/courses/${COURSE}/assignments`, {
    kind: "QUIZ",
    title: "Quiz Pandas",
    instructions: "Répondez aux questions suivantes.",
    maxScore: 20,
    questions: [{ text: "Fonction de lecture CSV ?", options: ["read_csv", "open"], correctIndex: 0 }],
  })
).data?.assignment;
check(!!quiz?.id, "faux serveur : quiz créé (données de test)");

await login("771000001", "1111");
if (quiz?.id) await call("POST", `/api/classroom/assignments/${quiz.id}/submit`, { quizAnswers: [0] });
const roomRaw = (await call("GET", `/api/classroom/${COURSE}`)).data.classroom;
keeps(
  roomRaw,
  cl.toClassroom(roomRaw),
  `salle de classe apprenant (${roomRaw.modules.length} module(s), ${roomRaw.assignments.length} travail(aux))`,
);

await login("771000005", "5555");
const tRoom = (await call("GET", `/api/trainer/courses/${COURSE}/classroom`)).data.classroom;
keeps(tRoom, cl.toTrainerClassroom(tRoom), `salle de classe formateur (${tRoom.sessions.length} séance(s))`);
const subs = (await call("GET", `/api/trainer/courses/${COURSE}/submissions`)).data.submissions;
keeps(subs, subs.map(cl.toSubmission), `rendus (${subs.length})`);
const enrollment = (await call("GET", `/api/trainer/students?courseId=${COURSE}`)).data.enrollments.find(
  (e) => e.userId,
);
const fileRaw = enrollment ? (await call("GET", `/api/trainer/enrollments/${enrollment.id}/file`)).data.file : null;
if (fileRaw) keeps(fileRaw, cl.toStudentFile(fileRaw), `fiche apprenant (${fileRaw.submissions.length} rendu(s))`);
else check(false, "fiche apprenant : aucune inscription trouvée");
logout();
