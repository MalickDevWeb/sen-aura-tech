/**
 * Faux serveur — domaine AVIS (contrat : contract/domains/reviews.ts ; règles : domains/avis).
 * - le client note ce qui le concerne et qui est terminé (une fois par élément) ;
 * - la note publique du professionnel est recalculée (fiche marketplace, formation) ;
 * - l'admin voit l'indice de fiabilité de chaque professionnel et peut masquer un avis abusif.
 */
import { validate } from "@/shared/validation";
import { checkReviewable, reliability, type ReviewSubjectType, type ReviewTargetRole } from "@/domains/avis";
import { adminReviewStatusSchema, reviewCreateSchema, type ReliabilityRowDTO, type ReviewDTO, type ReviewableItemDTO } from "../../../contract/domains/reviews";
import { audit, commit, newId, type MockDbData } from "../db";
import { fail, ok, type MockContext, type MockRoute } from "../router";

/** Stockage : liste ajoutée à la base au premier accès (avec quelques avis de démonstration). */
type StoredReview = ReviewDTO;
type DbWithReviews = MockDbData & { reviews?: StoredReview[] };

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

function demoReviews(): StoredReview[] {
  const r = (
    id: string,
    subjectType: ReviewSubjectType,
    subjectLabel: string,
    targetUserId: string,
    targetName: string,
    targetRole: ReviewTargetRole,
    authorName: string,
    rating: number,
    comment: string,
    days: number
  ): StoredReview => ({
    id,
    subjectType,
    subjectId: `${id}-SUJET`,
    subjectLabel,
    targetUserId,
    targetName,
    targetRole,
    authorId: `ext-${id.toLowerCase()}`,
    authorName,
    rating,
    comment,
    status: "PUBLIE",
    createdAt: daysAgo(days),
  });
  return [
    r("AV-001", "MISSION", "Remplacement de prises", "usr-test-pro", "Moussa Diop", "PROFESSIONAL", "Fatou Ndiaye", 5, "Ponctuel, travail propre et explications claires.", 40),
    r("AV-002", "MISSION", "Dépannage tableau électrique", "usr-test-pro", "Moussa Diop", "PROFESSIONAL", "Cheikh Sarr", 4, "Bon travail, un peu de retard à l'arrivée.", 25),
    r("AV-003", "BOOKING", "Installation d'un climatiseur", "usr-test-pro", "Moussa Diop", "PROFESSIONAL", "Aïda Faye", 5, "Très professionnel, je recommande.", 12),
    r("AV-004", "BOOKING", "Fuite sous évier", "PRO-002", "Abdoulaye Mbaye", "PROFESSIONAL", "Moustapha Diallo", 2, "Venu avec deux heures de retard, fuite toujours là le lendemain.", 30),
    r("AV-005", "BOOKING", "Remplacement chauffe-eau", "PRO-002", "Abdoulaye Mbaye", "PROFESSIONAL", "Khady Sow", 1, "Travail non terminé et injoignable ensuite.", 18),
    r("AV-006", "BOOKING", "Débouchage canalisation", "PRO-002", "Abdoulaye Mbaye", "PROFESSIONAL", "Ibou Ka", 2, "Prix annoncé non respecté.", 9),
    r("AV-007", "ORDER", "Commande CMD-2025-0412", "usr-test-vendeur-1", "Fatou Sall", "VENDEUR", "Babacar Ndour", 5, "Produit conforme, livré en 48 h.", 35),
    r("AV-008", "ORDER", "Commande CMD-2025-0430", "usr-test-vendeur-1", "Fatou Sall", "VENDEUR", "Marème Cissé", 4, "Bien emballé, livraison un peu longue.", 20),
    r("AV-009", "ORDER", "Commande CMD-2025-0455", "usr-test-vendeur-1", "Fatou Sall", "VENDEUR", "Pape Gaye", 5, "Vendeuse réactive, je recommande.", 6),
    r("AV-010", "COURSE", "Développement Web moderne avec React & Next.js", "usr-test-formateur-1", "Aminata Sy", "FORMATEUR", "Coumba Faye", 5, "Formation claire et très pratique.", 15),
    r("AV-011", "COURSE", "Python pour l'analyse de données", "usr-test-formateur-1", "Aminata Sy", "FORMATEUR", "Serigne Ndiaye", 5, "Excellente pédagogie.", 10),
    r("AV-012", "COURSE", "Développement Web moderne avec React & Next.js", "usr-test-formateur-1", "Aminata Sy", "FORMATEUR", "Aliou Badji", 4, "Contenu riche, quelques vidéos à mettre à jour.", 4),
    r("AV-013", "COURSE", "Cybersécurité essentielle pour les PME", "usr-test-formateur-2", "Cheikh Ba", "FORMATEUR", "Mariama Diallo", 3, "Contenu utile mais réponses lentes aux questions.", 8),
  ];
}

function reviews(db: MockDbData): StoredReview[] {
  const d = db as DbWithReviews;
  if (!d.reviews) d.reviews = demoReviews();
  return d.reviews;
}

/* ---------------- Éléments notables du client ---------------- */

interface Subject {
  type: ReviewSubjectType;
  id: string;
  label: string;
  ownerId: string;
  status?: string;
  progressPercent?: number;
  targetUserId: string;
  targetName: string;
  targetRole: ReviewTargetRole;
  date: string;
}

/** Tous les éléments que ce client pourrait noter (terminés ou non). */
function subjectsOf(db: MockDbData, userId: string): Subject[] {
  const out: Subject[] = [];
  for (const m of db.missions) {
    if (m.clientId !== userId || !m.proUserId) continue;
    const pro = db.users.find((u) => u.id === m.proUserId);
    out.push({ type: "MISSION", id: m.id, label: m.title, ownerId: m.clientId, status: m.status, targetUserId: m.proUserId, targetName: pro?.fullName || "Prestataire", targetRole: "PROFESSIONAL", date: m.completedAt || m.scheduledAt });
  }
  for (const b of db.bookings) {
    if (b.clientId !== userId) continue;
    const provider = db.providers.find((p) => p.id === b.proId);
    out.push({ type: "BOOKING", id: b.id, label: `${b.proCategory} — ${b.description || "réservation"}`.slice(0, 90), ownerId: b.clientId, status: b.status, targetUserId: provider?.userId || b.proId, targetName: b.proName, targetRole: "PROFESSIONAL", date: b.date });
  }
  for (const o of db.orders) {
    if (o.userId !== userId) continue;
    for (const vendorId of o.vendorIds) {
      const vendor = db.users.find((u) => u.id === vendorId);
      out.push({ type: "ORDER", id: `${o.id}~${vendorId}`, label: `Commande ${o.id}`, ownerId: o.userId, status: o.status, targetUserId: vendorId, targetName: vendor?.fullName || "Vendeur", targetRole: "VENDEUR", date: o.createdAt });
    }
  }
  for (const e of db.enrollments) {
    if (e.userId !== userId) continue;
    const c = db.courses.find((x) => x.id === e.courseId);
    if (!c) continue;
    out.push({ type: "COURSE", id: c.id, label: c.title, ownerId: userId, progressPercent: e.progressPercent, targetUserId: c.ownerId, targetName: c.instructorName, targetRole: "FORMATEUR", date: e.createdAt });
  }
  return out;
}

const alreadyReviewed = (db: MockDbData, userId: string, s: Subject) => reviews(db).some((r) => r.authorId === userId && r.subjectType === s.type && r.subjectId === s.id);

/** Note publique recalculée (avis publiés) : fiche marketplace du prestataire, formation. */
function refreshPublicRating(db: MockDbData, targetUserId: string, subject?: Subject) {
  const list = reviews(db).filter((r) => r.targetUserId === targetUserId && r.status === "PUBLIE");
  const rel = reliability(list.map((r) => r.rating));
  for (const p of db.providers) {
    if (p.userId === targetUserId || p.id === targetUserId) {
      p.rating = rel.average;
      p.reviewsCount = rel.count;
    }
  }
  if (subject?.type === "COURSE") {
    const course = db.courses.find((c) => c.id === subject.id);
    const courseReviews = reviews(db).filter((r) => r.subjectType === "COURSE" && r.subjectId === subject.id && r.status === "PUBLIE");
    if (course && courseReviews.length) course.rating = reliability(courseReviews.map((r) => r.rating)).average;
  }
}

/* ---------------- Routes ---------------- */

const me = (ctx: MockContext) => ctx.user!;

export const reviewsRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/reviews/pending",
    auth: "user",
    handler: (ctx) => {
      const items: ReviewableItemDTO[] = subjectsOf(ctx.db, me(ctx).id)
        .filter((s) => !checkReviewable({ type: s.type, status: s.status, progressPercent: s.progressPercent, isOwner: true, alreadyReviewed: alreadyReviewed(ctx.db, me(ctx).id, s) }))
        .map((s) => ({ subjectType: s.type, subjectId: s.id, subjectLabel: s.label, targetName: s.targetName, targetRole: s.targetRole, date: s.date }));
      return ok({ items });
    },
  },
  {
    method: "GET",
    path: "/api/reviews/mine",
    auth: "user",
    handler: (ctx) => ok({ reviews: reviews(ctx.db).filter((r) => r.authorId === me(ctx).id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }),
  },
  {
    method: "POST",
    path: "/api/reviews",
    auth: "user",
    handler: (ctx) => {
      const v = validate(reviewCreateSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Avis invalide.", { fieldErrors: v.errors });
      const user = me(ctx);
      const all = subjectsOf(ctx.db, user.id);
      const subject = all.find((s) => s.type === v.data.subjectType && s.id === v.data.subjectId);
      if (!subject) {
        // Élément d'un autre client ou inexistant : même réponse que s'il n'existait pas pour ce compte
        return fail(404, "Élément introuvable dans votre compte.");
      }
      const refused = checkReviewable({ type: subject.type, status: subject.status, progressPercent: subject.progressPercent, isOwner: subject.ownerId === user.id, alreadyReviewed: alreadyReviewed(ctx.db, user.id, subject) });
      if (refused) return fail(409, refused);
      const review: StoredReview = {
        id: newId("AV"),
        subjectType: subject.type,
        subjectId: subject.id,
        subjectLabel: subject.label,
        targetUserId: subject.targetUserId,
        targetName: subject.targetName,
        targetRole: subject.targetRole,
        authorId: user.id,
        authorName: user.fullName,
        rating: v.data.rating,
        criteria: v.data.criteria,
        comment: v.data.comment || "",
        status: "PUBLIE",
        createdAt: new Date().toISOString(),
      };
      reviews(ctx.db).push(review);
      refreshPublicRating(ctx.db, subject.targetUserId, subject);
      audit(user.id, "REVIEW_CREATED", review.id, `${subject.type} ${subject.id} · ${review.rating}/5`);
      commit();
      return ok({ review }, 201);
    },
  },
  {
    method: "GET",
    path: "/api/reviews/received",
    auth: ["PROFESSIONAL", "VENDEUR", "FORMATEUR"],
    handler: (ctx) => {
      const user = me(ctx);
      const providerIds = new Set(ctx.db.providers.filter((p) => p.userId === user.id).map((p) => p.id));
      const list = reviews(ctx.db)
        .filter((r) => r.status === "PUBLIE" && (r.targetUserId === user.id || providerIds.has(r.targetUserId)))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      // L'auteur est un client : son identifiant n'est jamais renvoyé au professionnel
      return ok({ reviews: list.map((r) => ({ ...r, authorId: "" })), summary: reliability(list.map((r) => r.rating)) });
    },
  },
  {
    method: "GET",
    path: "/api/admin/reliability",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const byTarget = new Map<string, StoredReview[]>();
      for (const r of reviews(ctx.db)) {
        if (r.status !== "PUBLIE") continue;
        byTarget.set(r.targetUserId, [...(byTarget.get(r.targetUserId) || []), r]);
      }
      const order = { RISQUE: 0, A_SURVEILLER: 1, NOUVEAU: 2, FIABLE: 3 } as const;
      const rows: ReliabilityRowDTO[] = [...byTarget.entries()].map(([targetId, list]) => {
        const user = ctx.db.users.find((u) => u.id === targetId);
        const provider = ctx.db.providers.find((p) => p.id === targetId);
        const rel = reliability(list.map((r) => r.rating));
        return {
          userId: targetId,
          name: user?.fullName || provider?.fullName || list[0].targetName,
          phone: user?.phone || provider?.phone || "",
          roles: [...new Set(list.map((r) => r.targetRole))],
          accountStatus: user?.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
          hasAccount: !!user,
          ...rel,
          lastReviewAt: list.map((r) => r.createdAt).sort().pop(),
        };
      });
      rows.sort((a, b) => order[a.level] - order[b.level] || a.average - b.average);
      return ok({ rows });
    },
  },
  {
    method: "GET",
    path: "/api/admin/reviews",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const userId = (ctx.query.get("userId") || "").trim();
      const list = reviews(ctx.db)
        .filter((r) => !userId || r.targetUserId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return ok({ reviews: list });
    },
  },
  {
    method: "PUT",
    path: "/api/admin/reviews/:id/status",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = validate(adminReviewStatusSchema, ctx.body);
      if (!v.ok) return fail(400, Object.values(v.errors)[0] || "Statut invalide.", { fieldErrors: v.errors });
      const review = reviews(ctx.db).find((r) => r.id === ctx.params.id);
      if (!review) return fail(404, "Avis introuvable.");
      review.status = v.data.status;
      refreshPublicRating(ctx.db, review.targetUserId);
      audit(ctx.user!.id, v.data.status === "MASQUE" ? "REVIEW_HIDDEN" : "REVIEW_RESTORED", review.id, review.targetName);
      commit();
      return ok({ review });
    },
  },
];
