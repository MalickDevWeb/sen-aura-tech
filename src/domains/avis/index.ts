/**
 * Domaine AVIS (futur reviews-service) : notes laissées par les clients après une intervention, une réservation,
 * une commande livrée ou une formation suivie, et indice de fiabilité de chaque professionnel (prestataire,
 * vendeur, formateur) qui aide l'administration à décider (surveiller, avertir, bloquer).
 * Règles pures, partagées par les écrans et le faux serveur.
 */

export type ReviewSubjectType = "MISSION" | "BOOKING" | "ORDER" | "COURSE";
export type ReviewTargetRole = "PROFESSIONAL" | "VENDEUR" | "FORMATEUR";

export const REVIEW_SUBJECT_LABELS: Record<ReviewSubjectType, string> = {
  MISSION: "Intervention",
  BOOKING: "Réservation",
  ORDER: "Commande",
  COURSE: "Formation",
};

export const REVIEW_TARGET_LABELS: Record<ReviewTargetRole, string> = {
  PROFESSIONAL: "Prestataire",
  VENDEUR: "Vendeur",
  FORMATEUR: "Formateur",
};

/** Critères notés (facultatifs) selon le type d'élément. */
export const REVIEW_CRITERIA: Record<ReviewSubjectType, { key: string; label: string }[]> = {
  MISSION: [
    { key: "punctuality", label: "Ponctualité" },
    { key: "quality", label: "Qualité du travail" },
    { key: "communication", label: "Communication" },
  ],
  BOOKING: [
    { key: "punctuality", label: "Ponctualité" },
    { key: "quality", label: "Qualité du travail" },
    { key: "communication", label: "Communication" },
  ],
  ORDER: [
    { key: "conformity", label: "Produit conforme" },
    { key: "delivery", label: "Délai de livraison" },
    { key: "communication", label: "Communication" },
  ],
  COURSE: [
    { key: "content", label: "Qualité du contenu" },
    { key: "pedagogy", label: "Pédagogie" },
    { key: "availability", label: "Disponibilité du formateur" },
  ],
};

export const REVIEW_COMMENT_MAX = 600;
/** Progression minimale pour noter une formation (on juge ce qu'on a vu). */
export const COURSE_REVIEW_MIN_PROGRESS = 50;

/** Le client peut-il noter cet élément ? `null` si oui, sinon le message. */
export function checkReviewable(input: {
  type: ReviewSubjectType;
  /** Statut de l'élément (TERMINEE, LIVREE…) ; pour une formation : progression en % */
  status?: string;
  progressPercent?: number;
  isOwner: boolean;
  alreadyReviewed: boolean;
}): string | null {
  if (!input.isOwner) return "Seul le client concerné peut laisser un avis.";
  if (input.alreadyReviewed) return "Vous avez déjà donné votre avis sur cet élément.";
  switch (input.type) {
    case "MISSION":
    case "BOOKING":
      return input.status === "TERMINEE" ? null : "Vous pourrez noter le prestataire une fois l'intervention terminée.";
    case "ORDER":
      return input.status === "LIVREE" ? null : "Vous pourrez noter le vendeur une fois la commande livrée.";
    case "COURSE":
      return (input.progressPercent ?? 0) >= COURSE_REVIEW_MIN_PROGRESS
        ? null
        : `Vous pourrez noter la formation après en avoir suivi au moins ${COURSE_REVIEW_MIN_PROGRESS} %.`;
  }
}

/* ---------------- Fiabilité ---------------- */

export type ReliabilityLevel = "NOUVEAU" | "FIABLE" | "A_SURVEILLER" | "RISQUE";

export const RELIABILITY_LABELS: Record<ReliabilityLevel, string> = {
  NOUVEAU: "Peu d'avis",
  FIABLE: "Fiable",
  A_SURVEILLER: "À surveiller",
  RISQUE: "Risque élevé",
};

/** Conseil affiché à l'administration (la décision reste humaine). */
export const RELIABILITY_ADVICE: Record<ReliabilityLevel, string> = {
  NOUVEAU: "Pas encore assez d'avis pour juger : suivre les premières prestations.",
  FIABLE: "Bons retours clients : rien à faire.",
  A_SURVEILLER: "Retours mitigés : lire les avis et contacter le professionnel.",
  RISQUE: "Nombreux avis négatifs : envisager un avertissement ou une suspension après vérification.",
};

export interface Reliability {
  /** Moyenne sur 5 (une décimale), 0 sans avis */
  average: number;
  count: number;
  /** Avis de 1 ou 2 étoiles */
  lowCount: number;
  level: ReliabilityLevel;
}

/** Indice de fiabilité à partir des notes (1 à 5). Peu d'avis = « Peu d'avis », sauf plusieurs mauvaises notes. */
export function reliability(ratings: readonly number[]): Reliability {
  const valid = ratings.filter((r) => Number.isFinite(r) && r >= 1 && r <= 5);
  const count = valid.length;
  const average = count ? Math.round((valid.reduce((s, r) => s + r, 0) / count) * 10) / 10 : 0;
  const lowCount = valid.filter((r) => r <= 2).length;
  let level: ReliabilityLevel;
  if (count === 0) level = "NOUVEAU";
  else if (average < 3 || lowCount >= 3) level = count < 2 ? "A_SURVEILLER" : "RISQUE";
  else if (count < 3) level = lowCount >= 1 ? "A_SURVEILLER" : "NOUVEAU";
  else if (average >= 4 && lowCount / count < 0.2) level = "FIABLE";
  else level = "A_SURVEILLER";
  return { average, count, lowCount, level };
}
