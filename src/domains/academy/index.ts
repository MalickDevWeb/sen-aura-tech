/**
 * Domaine ACADEMY (futur academy-service) : formations, inscriptions, progression, certificats, honoraires formateurs.
 * Règles pures, partagées par les écrans (Academy, espace formateur, admin).
 */
import { availableBalance, withdrawalError, defineLifecycle, fcfa, shareOf, sumFcfa, type Fcfa } from "@/shared/domain";

/** Part du prix d'une inscription payée reversée au formateur (le reste revient à la plateforme). */
export const TRAINER_SHARE_PERCENT = 70;
export const MIN_TRAINER_PAYOUT_FCFA = 5000;

/* ---------------- Inscriptions ---------------- */

export type EnrollmentPaymentStatus = "GRATUIT" | "EN_ATTENTE" | "PAYE" | "ANNULE";

/** Une formation payante démarre « en attente » (jamais de faux « payé ») ; une gratuite est acquise tout de suite. */
export function initialEnrollmentStatus(coursePriceFCFA: number): "EN_ATTENTE" | "GRATUIT" {
  return fcfa(coursePriceFCFA) > 0 ? "EN_ATTENTE" : "GRATUIT";
}

/** Seul l'admin confirme un paiement (Wave / Orange Money réglés hors site) ou annule. */
export const enrollmentPaymentLifecycle = defineLifecycle<EnrollmentPaymentStatus>({
  EN_ATTENTE: ["PAYE", "ANNULE"],
  PAYE: [],
  GRATUIT: [],
  ANNULE: [],
});

/** L'apprenant a-t-il accès au contenu ? */
export const hasCourseAccess = (status: EnrollmentPaymentStatus | string) => status === "PAYE" || status === "GRATUIT";

/* ---------------- Progression et certificat ---------------- */

export function checkProgressChange(progressPercent: number, certificateId?: string | null): string | null {
  if (certificateId) return "Certificat déjà délivré : la progression ne peut plus être modifiée.";
  if (!Number.isInteger(progressPercent) || progressPercent < 0 || progressPercent > 100)
    return "La progression doit être un entier entre 0 et 100.";
  return null;
}

/** Certificat délivré seulement à 100 % ; un certificat révoqué peut être remplacé. */
export function checkCertificateIssue(
  progressPercent: number,
  certificateId?: string | null,
  certificateRevoked = false,
): string | null {
  if (certificateId && !certificateRevoked) return `Certificat déjà délivré (${certificateId}).`;
  if (progressPercent < 100)
    return `Formation non terminée (${progressPercent} %) : le certificat ne peut être délivré qu'à 100 %.`;
  return null;
}

export function canIssueCertificate(
  progressPercent: number,
  certificateId?: string | null,
  certificateRevoked = false,
): boolean {
  return checkCertificateIssue(progressPercent, certificateId, certificateRevoked) === null;
}

export const CERTIFICATE_PATTERN = /^SAT-CERT-\d{4}-\d{4,}$/;

/** Numéro unique SAT-CERT-<année>-<NNNN> (numéro le plus haut de l'année + 1, à partir de 0101). */
export function nextCertificateNumber(
  existing: readonly (string | null | undefined)[],
  year = new Date().getFullYear(),
): string {
  const max = existing.reduce<number>((m, id) => {
    const match = /^SAT-CERT-(\d{4})-(\d+)$/.exec(id || "");
    return match && Number(match[1]) === year ? Math.max(m, Number(match[2])) : m;
  }, 100);
  return `SAT-CERT-${year}-${String(max + 1).padStart(4, "0")}`;
}

/**
 * Suppression d'une formation : définitive sans aucune inscription ; avec au moins une inscription (même annulée),
 * elle est archivée (hors catalogue et listes, les inscrits gardent la salle de classe et leurs certificats).
 */
export function courseDeletionMode(enrolledCount: number): "definitive" | "archiver" {
  return enrolledCount > 0 ? "archiver" : "definitive";
}

/* ---------------- Honoraires du formateur ---------------- */

export interface TrainerEarnings {
  sharePercent: number;
  totalEarnedFCFA: Fcfa;
  pendingFCFA: Fcfa;
  paidOutFCFA: Fcfa;
  requestedFCFA: Fcfa;
  availableBalanceFCFA: Fcfa;
}

/**
 * Honoraires = 70 % des inscriptions payées ; « à venir » = 70 % des inscriptions en attente de paiement.
 * Solde = acquis − versé − demandé.
 */
export function trainerEarnings(
  enrollments: readonly { coursePriceFCFA: number; paymentStatus: EnrollmentPaymentStatus | string }[],
  payouts: readonly { amountFCFA: number; status: string }[],
  sharePercent = TRAINER_SHARE_PERCENT,
): TrainerEarnings {
  const totalEarnedFCFA = sumFcfa(
    enrollments.filter((e) => e.paymentStatus === "PAYE").map((e) => shareOf(e.coursePriceFCFA, sharePercent)),
  );
  const pendingFCFA = sumFcfa(
    enrollments.filter((e) => e.paymentStatus === "EN_ATTENTE").map((e) => shareOf(e.coursePriceFCFA, sharePercent)),
  );
  const paidOutFCFA = sumFcfa(payouts.filter((p) => p.status === "PAYE").map((p) => p.amountFCFA));
  const requestedFCFA = sumFcfa(payouts.filter((p) => p.status === "EN_ATTENTE").map((p) => p.amountFCFA));
  return {
    sharePercent,
    totalEarnedFCFA,
    pendingFCFA,
    paidOutFCFA,
    requestedFCFA,
    availableBalanceFCFA: availableBalance(totalEarnedFCFA, paidOutFCFA, requestedFCFA),
  };
}

/** `minimum` : réglage de l'admin (Paramètres → Commissions → Retraits), sinon MIN_TRAINER_PAYOUT_FCFA. */
export function checkTrainerPayout(
  amount: number,
  balance: number,
  minimum: number = MIN_TRAINER_PAYOUT_FCFA,
): string | null {
  return withdrawalError(amount, balance, minimum);
}

/* ================================================================== */
/* Salle de classe (LMS) : modules, séances en direct, devoirs, quiz   */
/* ================================================================== */

export type LessonType = "VIDEO" | "TEXTE" | "PDF" | "LIEN";
export type AssignmentKind = "DEVOIR" | "EXERCICE" | "QUIZ";
export type SessionState = "A_VENIR" | "OUVERTE" | "EN_COURS" | "TERMINEE";

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Vidéo",
  TEXTE: "Texte",
  PDF: "Document PDF",
  LIEN: "Lien",
};
export const ASSIGNMENT_KIND_LABELS: Record<AssignmentKind, string> = {
  DEVOIR: "Devoir",
  EXERCICE: "Exercice",
  QUIZ: "Quiz",
};

/** Note sur 20 par défaut (barème sénégalais). */
export const DEFAULT_MAX_SCORE = 20;
/** La salle de visioconférence s'ouvre 15 minutes avant le début. */
export const SESSION_OPEN_BEFORE_MIN = 15;

/** Services de visioconférence acceptés (lien https uniquement). */
export const MEETING_HOSTS = [
  "meet.google.com",
  "zoom.us",
  "us02web.zoom.us",
  "us04web.zoom.us",
  "us05web.zoom.us",
  "us06web.zoom.us",
  "meet.jit.si",
  "teams.microsoft.com",
  "teams.live.com",
] as const;

/** Lien de visioconférence valide (https + service connu) : `null` si oui, sinon le message. */
export function checkMeetingLink(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return "Le lien de la séance n'est pas une adresse valide.";
  }
  if (u.protocol !== "https:") return "Le lien de la séance doit commencer par https://";
  const host = u.hostname.toLowerCase();
  const known = MEETING_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  return known ? null : "Utilisez un lien Google Meet, Zoom, Jitsi ou Microsoft Teams.";
}

/** Nom du service de visioconférence (affichage). */
export function meetingProvider(url: string): string {
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  if (host.includes("meet.google")) return "Google Meet";
  if (host.includes("zoom")) return "Zoom";
  if (host.includes("jit.si")) return "Jitsi Meet";
  if (host.includes("teams")) return "Microsoft Teams";
  return "Visioconférence";
}

/** État d'une séance en direct à l'instant `now` (salle ouverte 15 min avant). */
export function sessionState(startsAt: string, durationMin: number, now = Date.now()): SessionState {
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start)) return "TERMINEE";
  const end = start + Math.max(1, durationMin) * 60_000;
  if (now >= end) return "TERMINEE";
  if (now >= start) return "EN_COURS";
  if (now >= start - SESSION_OPEN_BEFORE_MIN * 60_000) return "OUVERTE";
  return "A_VENIR";
}

/** Progression = leçons terminées / leçons de la formation (arrondi), bornée à 0–100. */
export function lessonProgress(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((Math.min(completed, total) / total) * 100)));
}

export interface QuizResult {
  correct: number;
  total: number;
  /** Note sur `maxScore`, arrondie au demi-point */
  score: number;
  percent: number;
  passed: boolean;
}

/** Correction automatique d'un quiz : `answers[i]` = index choisi pour la question i. */
export function gradeQuiz(
  answers: readonly number[],
  correctIndexes: readonly number[],
  passingPercent: number,
  maxScore = DEFAULT_MAX_SCORE,
): QuizResult {
  const total = correctIndexes.length;
  const correct = correctIndexes.filter((c, i) => answers[i] === c).length;
  const percent = total ? Math.round((correct / total) * 100) : 0;
  const score = total ? Math.round((correct / total) * maxScore * 2) / 2 : 0;
  return { correct, total, score, percent, passed: percent >= passingPercent };
}

/** Rendu d'un devoir / exercice / quiz : `null` si permis, sinon le message. */
export function checkSubmission(input: {
  kind: AssignmentKind;
  alreadySubmitted: boolean;
  graded: boolean;
  hasContent: boolean;
  quizComplete?: boolean;
}): string | null {
  if (input.graded) return "Ce travail est déjà corrigé : il ne peut plus être modifié.";
  if (input.kind === "QUIZ") {
    if (input.alreadySubmitted) return "Un quiz ne se passe qu'une seule fois.";
    return input.quizComplete ? null : "Répondez à toutes les questions avant de valider.";
  }
  return input.hasContent ? null : "Ajoutez votre réponse ou un lien vers votre travail.";
}

/** Un devoir rendu après la date limite est accepté mais signalé « en retard ». */
export const isLate = (submittedAt: string, dueAt?: string) => !!dueAt && Date.parse(submittedAt) > Date.parse(dueAt);

/** Note attribuée par le formateur : bornes du barème. */
export function checkGrade(score: number, maxScore = DEFAULT_MAX_SCORE): string | null {
  if (!Number.isFinite(score)) return "La note doit être un nombre.";
  if (score < 0 || score > maxScore) return `La note doit être comprise entre 0 et ${maxScore}.`;
  return null;
}
