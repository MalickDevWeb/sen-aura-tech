/** Avis : routes (avis à donner, création, reçus, modération admin, fiabilité). */
import { validate } from "@/shared/validation";
import { checkReviewable, reliability } from "@/domains/avis";
import {
  adminReviewStatusSchema,
  reviewCreateSchema,
  type ReliabilityRowDTO,
  type ReviewableItemDTO,
} from "../../../../contract/domains/reviews";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import type { StoredReview } from "./demo";
import { alreadyReviewed, me, refreshPublicRating, reviews, subjectsOf } from "./shared";

export const reviewsRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/reviews/pending",
    auth: "user",
    handler: (ctx) => {
      const items: ReviewableItemDTO[] = subjectsOf(ctx.db, me(ctx).id)
        .filter(
          (s) =>
            !checkReviewable({
              type: s.type,
              status: s.status,
              progressPercent: s.progressPercent,
              isOwner: true,
              alreadyReviewed: alreadyReviewed(ctx.db, me(ctx).id, s),
            }),
        )
        .map((s) => ({
          subjectType: s.type,
          subjectId: s.id,
          subjectLabel: s.label,
          targetName: s.targetName,
          targetRole: s.targetRole,
          date: s.date,
        }));
      return ok({ items });
    },
  },
  {
    method: "GET",
    path: "/api/reviews/mine",
    auth: "user",
    handler: (ctx) =>
      ok({
        reviews: reviews(ctx.db)
          .filter((r) => r.authorId === me(ctx).id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      }),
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
      const refused = checkReviewable({
        type: subject.type,
        status: subject.status,
        progressPercent: subject.progressPercent,
        isOwner: subject.ownerId === user.id,
        alreadyReviewed: alreadyReviewed(ctx.db, user.id, subject),
      });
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
      return ok({
        reviews: list.map((r) => ({ ...r, authorId: "" })),
        summary: reliability(list.map((r) => r.rating)),
      });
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
          lastReviewAt: list
            .map((r) => r.createdAt)
            .sort()
            .pop(),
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
      audit(
        ctx.user!.id,
        v.data.status === "MASQUE" ? "REVIEW_HIDDEN" : "REVIEW_RESTORED",
        review.id,
        review.targetName,
      );
      commit();
      return ok({ review });
    },
  },
];
