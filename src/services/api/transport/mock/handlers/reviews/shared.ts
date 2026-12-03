/** Avis : accès à la collection, sujets notables, note publique. */
import { reliability, type ReviewSubjectType, type ReviewTargetRole } from "@/domains/avis";
import { type MockDbData } from "../../db";
import { type MockContext } from "../../router";
import { type DbWithReviews, type StoredReview, demoReviews } from "./demo";

export function reviews(db: MockDbData): StoredReview[] {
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
export function subjectsOf(db: MockDbData, userId: string): Subject[] {
  const out: Subject[] = [];
  for (const m of db.missions) {
    if (m.clientId !== userId || !m.proUserId) continue;
    const pro = db.users.find((u) => u.id === m.proUserId);
    out.push({
      type: "MISSION",
      id: m.id,
      label: m.title,
      ownerId: m.clientId,
      status: m.status,
      targetUserId: m.proUserId,
      targetName: pro?.fullName || "Prestataire",
      targetRole: "PROFESSIONAL",
      date: m.completedAt || m.scheduledAt,
    });
  }
  for (const b of db.bookings) {
    if (b.clientId !== userId) continue;
    const provider = db.providers.find((p) => p.id === b.proId);
    out.push({
      type: "BOOKING",
      id: b.id,
      label: `${b.proCategory} — ${b.description || "réservation"}`.slice(0, 90),
      ownerId: b.clientId,
      status: b.status,
      targetUserId: provider?.userId || b.proId,
      targetName: b.proName,
      targetRole: "PROFESSIONAL",
      date: b.date,
    });
  }
  for (const o of db.orders) {
    if (o.userId !== userId) continue;
    for (const vendorId of o.vendorIds) {
      const vendor = db.users.find((u) => u.id === vendorId);
      out.push({
        type: "ORDER",
        id: `${o.id}~${vendorId}`,
        label: `Commande ${o.id}`,
        ownerId: o.userId,
        status: o.status,
        targetUserId: vendorId,
        targetName: vendor?.fullName || "Vendeur",
        targetRole: "VENDEUR",
        date: o.createdAt,
      });
    }
  }
  for (const e of db.enrollments) {
    if (e.userId !== userId) continue;
    const c = db.courses.find((x) => x.id === e.courseId);
    if (!c) continue;
    out.push({
      type: "COURSE",
      id: c.id,
      label: c.title,
      ownerId: userId,
      progressPercent: e.progressPercent,
      targetUserId: c.ownerId,
      targetName: c.instructorName,
      targetRole: "FORMATEUR",
      date: e.createdAt,
    });
  }
  return out;
}

export const alreadyReviewed = (db: MockDbData, userId: string, s: Subject) =>
  reviews(db).some((r) => r.authorId === userId && r.subjectType === s.type && r.subjectId === s.id);

/** Note publique recalculée (avis publiés) : fiche marketplace du prestataire, formation. */
export function refreshPublicRating(db: MockDbData, targetUserId: string, subject?: Subject) {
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
    const courseReviews = reviews(db).filter(
      (r) => r.subjectType === "COURSE" && r.subjectId === subject.id && r.status === "PUBLIE",
    );
    if (course && courseReviews.length) course.rating = reliability(courseReviews.map((r) => r.rating)).average;
  }
}

/* ---------------- Routes ---------------- */

export const me = (ctx: MockContext) => ctx.user!;
