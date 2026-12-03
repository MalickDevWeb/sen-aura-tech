/**
 * Mappeurs des avis clients et de l'indice de fiabilité.
 * Contrat : contract/domains/reviews.ts (types du domaine : @/domains/avis).
 */
import type { ReliabilityLevel, ReviewSubjectType, ReviewTargetRole } from "@/domains/avis";
import type {
  ReliabilityRowDTO,
  ReliabilitySummaryDTO,
  ReviewableItemDTO,
  ReviewDTO,
  ReviewStatus,
} from "../contract/domains/reviews";
import { f, isRecord, mapper, type Field } from "./core";

/* ---------------- Valeurs fermées ---------------- */

export const REVIEW_SUBJECT_TYPES: readonly ReviewSubjectType[] = ["MISSION", "BOOKING", "ORDER", "COURSE"];
export const REVIEW_TARGET_ROLES: readonly ReviewTargetRole[] = ["PROFESSIONAL", "VENDEUR", "FORMATEUR"];
/** Statut illisible → MASQUE : un avis n'est jamais affiché comme publié sans que le serveur le dise. */
export const REVIEW_STATUSES: readonly ReviewStatus[] = ["PUBLIE", "MASQUE"];
/** Niveau illisible → NOUVEAU (pas assez d'avis), jamais un faux « fiable ». */
export const RELIABILITY_LEVELS: readonly ReliabilityLevel[] = ["NOUVEAU", "FIABLE", "A_SURVEILLER", "RISQUE"];
const ACCOUNT_STATUSES: readonly ReliabilityRowDTO["accountStatus"][] = ["ACTIVE", "SUSPENDED"];

/* ---------------- Lecteurs propres au domaine ---------------- */

/** Applique une conversion à la valeur lue par un autre lecteur (alias conservés). */
function via<A, B>(base: Field<A>, convert: (a: A) => B): Field<B> {
  return {
    read: (raw, key) => convert(base.read(raw, key)),
    from: (...aliases) => via(base.from(...aliases), convert),
  };
}

/** Liste de valeurs fermées (insensible à la casse) ; les valeurs inconnues sont écartées. */
const oneOfList = <V extends string>(values: readonly V[]): Field<V[]> =>
  via(f.strList(), (list) =>
    list
      .map((s) => values.find((v) => v.toUpperCase() === s.trim().toUpperCase()))
      .filter((v): v is V => v !== undefined),
  );

/** Notes par critère `{ ponctualite: 5 }` : clés conservées, notes lisibles seulement (texte « 4 » accepté). */
const optScores = (): Field<Record<string, number> | undefined> =>
  via(f.passthrough<unknown>(), (v) => {
    if (!isRecord(v)) return undefined;
    const out: Record<string, number> = {};
    for (const [k, x] of Object.entries(v)) {
      const n = typeof x === "number" ? x : typeof x === "string" && x.trim() !== "" ? Number(x) : NaN;
      if (Number.isFinite(n)) out[k] = n;
    }
    return out;
  });

/* ---------------- Avis ---------------- */

export const toReview = mapper<ReviewDTO>({
  id: f.str(),
  subjectType: f.oneOf(REVIEW_SUBJECT_TYPES, "MISSION"),
  subjectId: f.str(),
  subjectLabel: f.str(),
  targetUserId: f.str(),
  targetName: f.str(),
  targetRole: f.oneOf(REVIEW_TARGET_ROLES, "PROFESSIONAL"),
  authorId: f.str(),
  authorName: f.str(),
  rating: f.num(),
  criteria: optScores(),
  comment: f.str(),
  status: f.oneOf(REVIEW_STATUSES, "MASQUE"),
  createdAt: f.date(),
});

/** Élément terminé que le client peut encore noter (type et identifiant renvoyés tels quels à POST /api/reviews). */
export const toReviewableItem = mapper<ReviewableItemDTO>({
  subjectType: f.oneOf(REVIEW_SUBJECT_TYPES, "MISSION"),
  subjectId: f.str(),
  subjectLabel: f.str(),
  targetName: f.str(),
  targetRole: f.oneOf(REVIEW_TARGET_ROLES, "PROFESSIONAL"),
  date: f.date(),
});

/* ---------------- Fiabilité ---------------- */

export const toReliabilitySummary = mapper<ReliabilitySummaryDTO>({
  average: f.num(),
  count: f.num(),
  lowCount: f.num(),
  level: f.oneOf(RELIABILITY_LEVELS, "NOUVEAU"),
});

export const toReliabilityRow = mapper<ReliabilityRowDTO>({
  ...toReliabilitySummary.spec,
  userId: f.str(),
  name: f.str(),
  phone: f.str(),
  roles: oneOfList(REVIEW_TARGET_ROLES),
  /** Statut illisible → ACTIVE : l'écran traite déjà tout ce qui n'est pas SUSPENDED comme actif. */
  accountStatus: f.oneOf(ACCOUNT_STATUSES, "ACTIVE"),
  hasAccount: f.bool(),
  lastReviewAt: f.optDate(),
});
