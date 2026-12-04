/** Academy (faux serveur) : conversions vers les DTO du contrat, gains et profil formateur. */
import { shareOf } from "@/shared/domain";
import type {
  MyEnrollmentDTO,
  TrainerCourseDTO,
  TrainerEarningsDTO,
  TrainerEnrollmentDTO,
  TrainerProfileDTO,
  VerifiedCertificateDTO,
} from "../../../../contract/domains/academy";
import { type CourseUpdateInput } from "../../../../contract/domains/academy.schemas";
import { newId, type MockCourse, type MockDbData } from "../../db";
import { type MockContext } from "../../router";
import {
  type AcademyCourse,
  type AcademyDb,
  type AcademyEnrollment,
  courses,
  enrollments,
  hoursOf,
  instructorTitleOf,
  trainerProfileRow,
  trainerShare,
  enrollmentShare,
} from "./core";

export function toCourseDTO(c: AcademyCourse, data: MockDbData, withCounts: boolean): TrainerCourseDTO {
  const dto: TrainerCourseDTO = {
    id: c.id,
    ownerId: c.ownerId,
    title: c.title,
    category: c.category,
    level: c.level,
    description: c.description || "",
    duration: c.duration || (c.durationHours ? `${c.durationHours} h` : ""),
    durationHours: c.durationHours || 0,
    priceFCFA: c.priceFCFA,
    thumbnail: c.thumbnail || "",
    coverImage: c.coverImage,
    videoUrl: c.videoUrl,
    mainMediaUrl: c.mainMediaUrl,
    attachmentImages: c.attachmentImages || [],
    curriculum: c.curriculum || [],
    lessonsCount: c.lessonsCount || 0,
    instructorName: c.instructorName,
    instructor: c.instructorName,
    instructorAvatar: c.instructorAvatar || "",
    rating: c.rating || 0,
    studentsEnrolled: c.studentsEnrolled || 0,
    studentsCount: c.studentsCount ?? c.studentsEnrolled ?? 0,
    certificateProvided: c.certificateProvided !== false,
    status: c.status,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
  if (withCounts) dto.enrollmentsCount = data.enrollments.filter((e) => e.courseId === c.id).length;
  return dto;
}

export function toMyEnrollment(e: AcademyEnrollment, c: AcademyCourse): MyEnrollmentDTO {
  return {
    id: e.id,
    courseId: e.courseId,
    progressPercent: e.progressPercent,
    paymentStatus: e.paymentStatus || "PAYE",
    certificateId: e.certificateId,
    createdAt: e.createdAt,
    course: {
      id: c.id,
      title: c.title,
      category: c.category,
      level: c.level,
      instructorName: c.instructorName,
      thumbnail: c.thumbnail || "",
      duration: c.duration || "",
      priceFCFA: c.priceFCFA,
      status: c.status,
    },
  };
}

export function toTrainerEnrollment(e: AcademyEnrollment, data: MockDbData): TrainerEnrollmentDTO {
  const c = data.courses.find((x) => x.id === e.courseId);
  const u = e.userId ? data.users.find((x) => x.id === e.userId) : undefined;
  return {
    id: e.id,
    courseId: e.courseId,
    courseTitle: c?.title || "Formation supprimée",
    userId: e.userId,
    studentName: e.studentName,
    phone: u?.phone || "",
    progressPercent: e.progressPercent,
    paymentStatus: e.paymentStatus || "PAYE",
    certificateId: e.certificateId,
    certificateIssuedAt: e.certificateIssuedAt,
    createdAt: e.createdAt,
  };
}

export function toCertificate(e: AcademyEnrollment, data: MockDbData): VerifiedCertificateDTO {
  const c = data.courses.find((x) => x.id === e.courseId) as AcademyCourse | undefined;
  return {
    id: e.certificateId!,
    certificateNumber: e.certificateId!,
    studentName: e.studentName,
    courseTitle: c?.title || "Formation SEN AURA Academy",
    scoreOrMention: e.certificateMention || "Formation validée",
    badgeTitle: "SEN AURA ACADEMY",
    instructorName: c?.instructorName,
    instructorTitle: instructorTitleOf(data, (c as { ownerId?: string } | undefined)?.ownerId),
    category: c?.category,
    hoursCount: c?.durationHours || undefined,
    issueDate: e.certificateIssuedAt || e.createdAt,
    institution: "SEN AURA ACADEMY Dakar",
    status: "AUTHENTIQUE",
  };
}

/** Applique les champs validés à une formation (création ou modification partielle). */
export function applyCourseFields(c: AcademyCourse, v: CourseUpdateInput): void {
  if (v.title !== undefined) c.title = v.title;
  if (v.category !== undefined) c.category = v.category as MockCourse["category"];
  if (v.level !== undefined) c.level = v.level;
  if (v.description !== undefined) c.description = v.description;
  if (v.duration !== undefined) {
    c.duration = v.duration;
    c.durationHours = hoursOf(v.duration);
  }
  if (v.priceFCFA !== undefined) c.priceFCFA = v.priceFCFA;
  if (v.mainMediaUrl !== undefined) {
    const video = (v.mediaType ?? (c.videoUrl && !c.thumbnail ? "video" : "image")) === "video";
    c.mainMediaUrl = v.mainMediaUrl;
    if (video) {
      c.videoUrl = v.mainMediaUrl;
      c.thumbnail = "";
      c.coverImage = undefined;
    } else {
      c.thumbnail = v.mainMediaUrl;
      c.coverImage = v.mainMediaUrl;
      c.videoUrl = undefined;
    }
  }
  if (v.attachmentImages !== undefined) c.attachmentImages = v.attachmentImages;
  if (v.curriculum !== undefined) {
    c.curriculum = v.curriculum;
    c.lessonsCount = v.curriculum.length;
  }
  if (v.status !== undefined) c.status = v.status;
  c.updatedAt = new Date().toISOString();
}

export function newCourse(ownerId: string, instructorName: string): AcademyCourse {
  const now = new Date().toISOString();
  return {
    id: newId("CRS"),
    ownerId,
    title: "",
    category: "Informatique & Dev",
    instructorName,
    instructor: instructorName,
    instructorAvatar: "",
    level: "Tous niveaux",
    durationHours: 0,
    duration: "",
    priceFCFA: 0,
    rating: 0,
    studentsEnrolled: 0,
    studentsCount: 0,
    thumbnail: "",
    lessonsCount: 0,
    certificateProvided: true,
    description: "",
    status: "PUBLIE",
    attachmentImages: [],
    curriculum: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function earningsFor(ctx: MockContext, trainerId: string): TrainerEarningsDTO {
  const d = ctx.db as AcademyDb;
  const mine = courses(ctx).filter((c) => c.ownerId === trainerId);
  const byCourse = mine.map((c) => {
    const paid = enrollments(ctx).filter((e) => e.courseId === c.id && (e.paymentStatus || "PAYE") === "PAYE");
    return {
      courseId: c.id,
      title: c.title,
      paidEnrollments: paid.length,
      // Part figée dans chaque inscription (barème Academy en vigueur à sa création).
      earnedFCFA: paid.reduce((sum, e) => sum + shareOf(c.priceFCFA, enrollmentShare(ctx.db, e)), 0),
    };
  });
  const pendingFCFA = mine.reduce(
    (sum, c) =>
      sum +
      enrollments(ctx)
        .filter((e) => e.courseId === c.id && e.paymentStatus === "EN_ATTENTE")
        .reduce((s, e) => s + shareOf(c.priceFCFA, enrollmentShare(ctx.db, e)), 0),
    0,
  );
  const payouts = (d.trainerPayouts || [])
    .filter((p) => p.trainerId === trainerId)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const earnedFCFA = byCourse.reduce((s, x) => s + x.earnedFCFA, 0);
  const paidOutFCFA = payouts.filter((p) => p.status === "PAYE").reduce((s, p) => s + p.amountFCFA, 0);
  const requestedFCFA = payouts.filter((p) => p.status === "EN_ATTENTE").reduce((s, p) => s + p.amountFCFA, 0);
  return {
    sharePercent: trainerShare(ctx.db),
    earnedFCFA,
    pendingFCFA,
    paidOutFCFA,
    requestedFCFA,
    balanceFCFA: Math.max(0, earnedFCFA - paidOutFCFA - requestedFCFA),
    byCourse,
    // ReversementFormateurDto : la note de traitement (motif de rejet) reste côté administration.
    payouts: payouts.map((p) => {
      const { note: _n, ...dto } = p as typeof p & { note?: string };
      return dto;
    }),
  };
}

export function profileDTO(ctx: MockContext): TrainerProfileDTO | null {
  const row = trainerProfileRow(ctx.db, ctx.user!.id);
  if (!row) return null;
  const extra = ((row as any).data || {}) as Partial<TrainerProfileDTO>;
  return {
    displayName: row.display_name || ctx.user!.fullName,
    academyName: row.academy_name || "",
    domain: row.profession || extra.domain || "Développement Web & IA",
    bio: row.bio || "",
    region: row.region || ctx.user!.region || "Dakar",
    whatsapp: extra.whatsapp ?? ctx.user!.phone ?? "",
    hourlyRateFCFA: Number(extra.hourlyRateFCFA) || 0,
    certifications: Array.isArray(extra.certifications) ? extra.certifications : [],
    available: extra.available !== false,
    avatar: extra.avatar || "",
    status: row.status,
  };
}
