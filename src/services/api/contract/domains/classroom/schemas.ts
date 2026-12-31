/** Contrat API, salle de classe (LMS) : schémas de validation (formulaires ET serveur). */
import { futureDate, httpsUrl, intRange, longText, oneOf, shortText, z } from "@/shared/validation";
import { checkMeetingLink } from "@/domains/academy";

const optionalId = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9._-]{1,60}$/, "Identifiant invalide.")
  .optional();

/**
 * Lien d'un média de cours : https:// seulement (Cloudinary, YouTube, site), sans espace — même règle et même message
 * que le backend (academy, UrlContenu). Un fichier téléversé est une adresse https du stockage des médias.
 */
const SAFE_MEDIA = /^https:\/\/\S+$/;
const mediaUrl = (label: string, required = false) => {
  const u = z
    .string()
    .trim()
    .max(15_000_000, `${label} est trop volumineux.`)
    .refine((v) => SAFE_MEDIA.test(v), `${label} doit commencer par https:// (ou être un fichier téléversé).`);
  return required ? u : z.union([z.literal("").transform(() => undefined), u]).optional();
};

const resourceSchema = z.object({
  id: optionalId,
  title: shortText("Le titre de la ressource", { min: 2, max: 120 }),
  url: mediaUrl("Le lien de la ressource", true),
  kind: oneOf(["PDF", "LIEN", "IMAGE", "VIDEO"] as const, "Le type de ressource"),
});

const lessonSchema = z
  .object({
    id: optionalId,
    title: shortText("Le titre de la leçon", { min: 2, max: 140 }),
    type: oneOf(["VIDEO", "TEXTE", "PDF", "LIEN"] as const, "Le type de leçon"),
    url: mediaUrl("Le lien de la leçon"),
    content: longText("Le contenu", { required: false, max: 8000 }).optional(),
    durationMin: intRange("La durée", 0, 600).optional(),
    resources: z.array(resourceSchema).max(10, "10 ressources maximum par leçon.").default([]),
  })
  .superRefine((l, ctx) => {
    if (l.type === "TEXTE" && !l.content?.trim())
      ctx.addIssue({ code: "custom", path: ["content"], message: "Écrivez le contenu de la leçon." });
    if (l.type !== "TEXTE" && !l.url)
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Ajoutez le lien de la vidéo, du PDF ou de la page (https://).",
      });
  });

export const modulesSaveSchema = z.object({
  modules: z
    .array(
      z.object({
        id: optionalId,
        title: shortText("Le titre du module", { min: 2, max: 120 }),
        description: longText("La description du module", { required: false, max: 8000 }).optional(),
        objectives: longText("Les objectifs du module", { required: false, max: 8000 }).optional(),
        prerequisites: longText("Les prérequis du module", { required: false, max: 3000 }).optional(),
        imageUrl: mediaUrl("L'image du module").optional(),
        level: oneOf(["DEBUTANT", "INTERMEDIAIRE", "AVANCE"] as const, "Le niveau du module").optional(),
        published: z.boolean().default(true),
        opensAt: z.string().datetime({ offset: true }).optional(),
        lessons: z.array(lessonSchema).max(40, "40 leçons maximum par module."),
      }),
    )
    .max(30, "30 modules maximum."),
});
export type ModulesSaveInput = z.infer<typeof modulesSaveSchema>;

export const sessionCreateSchema = z.object({
  title: shortText("Le titre de la séance", { min: 3, max: 120 }),
  startsAt: futureDate("La date de la séance"),
  durationMin: intRange("La durée", 15, 480),
  link: z
    .string({ message: "Le lien de la séance est obligatoire." })
    .trim()
    .max(500, "Le lien est trop long.")
    .superRefine((v, ctx) => {
      const err = checkMeetingLink(v);
      if (err) ctx.addIssue({ code: "custom", message: err });
    }),
  notes: longText("Les consignes", { required: false, max: 600 }).optional(),
});
export type SessionCreateInput = z.infer<typeof sessionCreateSchema>;

const questionSchema = z
  .object({
    id: optionalId,
    text: shortText("La question", { min: 3, max: 300 }),
    options: z
      .array(shortText("La réponse", { min: 1, max: 200 }))
      .min(2, "Au moins 2 réponses.")
      .max(6, "6 réponses maximum."),
    correctIndex: intRange("La bonne réponse", 0, 5),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "Choisissez la bonne réponse parmi les propositions.",
    path: ["correctIndex"],
  });

export const assignmentCreateSchema = z
  .object({
    kind: oneOf(["DEVOIR", "EXERCICE", "QUIZ"] as const, "Le type"),
    title: shortText("Le titre", { min: 3, max: 140 }),
    instructions: longText("Les consignes", { min: 10, max: 3000 }),
    moduleId: optionalId,
    dueAt: futureDate("La date limite").optional(),
    maxScore: intRange("Le barème", 1, 100).default(20),
    questions: z.array(questionSchema).max(30, "30 questions maximum.").optional(),
  })
  .superRefine((a, ctx) => {
    if (a.kind === "QUIZ" && !a.questions?.length)
      ctx.addIssue({ code: "custom", path: ["questions"], message: "Ajoutez au moins une question au quiz." });
  });
export type AssignmentCreateInput = z.infer<typeof assignmentCreateSchema>;

export const submissionSchema = z.object({
  answerText: longText("Votre réponse", { required: false, max: 6000 }).optional(),
  link: httpsUrl("Le lien de votre travail"),
  quizAnswers: z
    .array(intRange("La réponse", 0, 9))
    .max(30)
    .optional(),
});
export type SubmissionInput = z.infer<typeof submissionSchema>;

export const gradeSchema = z.object({
  score: z.coerce
    .number({ message: "La note doit être un nombre." })
    .min(0, "La note ne peut pas être négative.")
    .max(100, "Note trop élevée."),
  feedback: longText("L'appréciation", { required: false, max: 1500 }).optional(),
});
export type GradeInput = z.infer<typeof gradeSchema>;
