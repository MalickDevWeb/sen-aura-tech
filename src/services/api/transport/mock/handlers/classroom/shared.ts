/** Faux serveur (classroom) : données et outils communs aux routes du domaine. */
import { hasCourseAccess } from "@/domains/academy";
import {
  type AssignmentDTO,
  type CourseModuleDTO,
  type LiveSessionDTO,
  type SubmissionDTO,
} from "../../../../contract/domains/classroom";
import { type MockDbData } from "../../db";
import { fail, type MockContext, type MockResponse, type MockRoute } from "../../router";

/* ---------------- Stockage ---------------- */

export interface ClassroomStore {
  modules: Record<string, CourseModuleDTO[]>;
  sessions: LiveSessionDTO[];
  assignments: AssignmentDTO[];
  submissions: SubmissionDTO[];
  /** inscription → leçons terminées */
  progress: Record<string, string[]>;
}
export type DbWithClassroom = MockDbData & { classroom?: ClassroomStore };

export const H = 3_600_000;
export const D = 24 * H;
export const at = (ms: number) => new Date(Date.now() + ms).toISOString();

export function demoStore(): ClassroomStore {
  const react: CourseModuleDTO[] = [
    {
      id: "MOD-AS1-1",
      title: "Les bases de React",
      lessons: [
        {
          id: "LEC-AS1-1",
          title: "Bienvenue et installation de l'environnement",
          type: "VIDEO",
          url: "https://www.youtube.com/watch?v=SqcY0GlETPk",
          durationMin: 12,
          resources: [
            {
              id: "RES-AS1-1",
              title: "Guide d'installation (Node.js, VS Code)",
              url: "https://nodejs.org/fr/download",
              kind: "LIEN",
            },
          ],
        },
        {
          id: "LEC-AS1-2",
          title: "Composants et props",
          type: "TEXTE",
          content:
            "Un composant React est une fonction qui renvoie de l'interface.\n\nLes props sont ses paramètres : elles circulent du parent vers l'enfant et ne se modifient pas dans l'enfant.\n\nÀ retenir : un composant = une responsabilité, des noms explicites, des props simples.",
          durationMin: 15,
          resources: [],
        },
        {
          id: "LEC-AS1-3",
          title: "État et événements (useState)",
          type: "VIDEO",
          url: "https://www.youtube.com/watch?v=O6P86uwfdR0",
          durationMin: 18,
          resources: [
            {
              id: "RES-AS1-2",
              title: "Documentation officielle de useState",
              url: "https://react.dev/reference/react/useState",
              kind: "LIEN",
            },
          ],
        },
      ],
    },
    {
      id: "MOD-AS1-2",
      title: "Next.js en pratique",
      lessons: [
        {
          id: "LEC-AS1-4",
          title: "Pages, routes et mise en page",
          type: "LIEN",
          url: "https://nextjs.org/learn",
          durationMin: 25,
          resources: [],
        },
        {
          id: "LEC-AS1-5",
          title: "Fiche mémo : bonnes pratiques",
          type: "PDF",
          url: "https://www.africau.edu/images/default/sample.pdf",
          durationMin: 10,
          resources: [],
        },
      ],
    },
  ];
  const cyber: CourseModuleDTO[] = [
    {
      id: "MOD-CB1-1",
      title: "Comprendre les menaces",
      lessons: [
        {
          id: "LEC-CB1-1",
          title: "Hameçonnage : reconnaître un faux message",
          type: "TEXTE",
          content:
            "Vérifiez toujours l'expéditeur, ne cliquez pas sur un lien inattendu, et ne communiquez jamais un code reçu par SMS.",
          durationMin: 10,
          resources: [],
        },
        {
          id: "LEC-CB1-2",
          title: "Mots de passe et double authentification",
          type: "VIDEO",
          url: "https://www.youtube.com/watch?v=hGRii5f_uSc",
          durationMin: 14,
          resources: [],
        },
      ],
    },
  ];
  return {
    modules: { "CRS-AS-001": react, "CRS-CB-001": cyber },
    sessions: [
      {
        id: "SEA-AS1-1",
        courseId: "CRS-AS-001",
        title: "Séance en direct : questions-réponses sur les composants",
        startsAt: at(2 * D + 18 * H - (Date.now() % H)),
        durationMin: 60,
        link: "https://meet.google.com/abc-defg-hij",
        notes: "Préparez vos questions sur les props et l'état.",
      },
      {
        id: "SEA-AS1-0",
        courseId: "CRS-AS-001",
        title: "Lancement de la promotion",
        startsAt: at(-6 * D),
        durationMin: 45,
        link: "https://meet.jit.si/SenAuraAcademyReact",
      },
      {
        id: "SEA-CB1-1",
        courseId: "CRS-CB-001",
        title: "Atelier : sécuriser la messagerie de l'entreprise",
        startsAt: at(4 * D),
        durationMin: 90,
        link: "https://zoom.us/j/1234567890",
      },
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
          {
            id: "Q1",
            text: "À quoi servent les props ?",
            options: [
              "À stocker l'état interne",
              "À transmettre des données du parent à l'enfant",
              "À appeler une API",
            ],
            correctIndex: 1,
          },
          {
            id: "Q2",
            text: "Quel hook gère un état local ?",
            options: ["useState", "useEffect", "useMemo"],
            correctIndex: 0,
          },
          {
            id: "Q3",
            text: "Un composant React est…",
            options: ["une classe CSS", "une fonction qui renvoie de l'interface", "une base de données"],
            correctIndex: 1,
          },
        ],
        createdAt: at(-5 * D),
      },
      {
        id: "TRV-AS1-DEV",
        courseId: "CRS-AS-001",
        moduleId: "MOD-AS1-2",
        kind: "DEVOIR",
        title: "Devoir : page d'accueil d'une boutique avec Next.js",
        instructions:
          "Réalisez une page d'accueil (titre, 3 produits, bouton « Commander »). Envoyez le lien de votre dépôt GitHub ou de votre site en ligne, et expliquez vos choix en quelques lignes.",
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
        answerText:
          "Adresse de l'expéditeur différente du nom affiché, lien vers un site inconnu, demande urgente de code.",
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

export function store(db: MockDbData): ClassroomStore {
  const d = db as DbWithClassroom;
  if (!d.classroom) d.classroom = demoStore();
  return d.classroom;
}

/* ---------------- Accès ---------------- */

export const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

export function trainerCourse(
  ctx: MockContext,
  courseId: string,
): { course: MockDbData["courses"][number] } | { error: MockResponse } {
  const course = ctx.db.courses.find((c) => c.id === courseId);
  if (!course) return { error: fail(404, "Formation introuvable.") };
  if (!isAdmin(ctx) && course.ownerId !== ctx.user!.id)
    return { error: fail(403, "Cette formation appartient à un autre formateur.") };
  return { course };
}

/** Inscription de l'apprenant connecté, à jour de paiement. */
export function learnerEnrollment(ctx: MockContext, courseId: string) {
  const e = ctx.db.enrollments.find((x) => x.courseId === courseId && x.userId === ctx.user!.id);
  if (!e) return { error: fail(403, "Vous n'êtes pas inscrit à cette formation.") };
  if (!hasCourseAccess(e.paymentStatus ?? "PAYE"))
    return { error: fail(403, "Votre inscription sera active dès la confirmation de votre paiement.") };
  return { enrollment: e };
}

export const academySetting = <T>(db: MockDbData, key: string, fallback: T): T => {
  const v = (db.config?.site as { academy?: Record<string, unknown> } | null)?.academy?.[key];
  return v === undefined || v === null || v === "" ? fallback : (v as T);
};
export const passingPercent = (db: MockDbData) => Number(academySetting(db, "passingScorePercent", 80)) || 80;

export const lessonIds = (modules: CourseModuleDTO[]) => modules.flatMap((m) => m.lessons.map((l) => l.id));
/** Quiz sans les bonnes réponses (vue apprenant avant passage). */
export const hideAnswers = (a: AssignmentDTO): AssignmentDTO =>
  a.questions ? { ...a, questions: a.questions.map(({ correctIndex: _hidden, ...q }) => q) } : a;

/* ---------------- Routes ---------------- */

export const TRAINER = ["FORMATEUR"] as MockRoute["auth"];
