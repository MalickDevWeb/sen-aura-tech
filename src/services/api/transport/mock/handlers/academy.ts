/**
 * Faux serveur — domaine c. Academy, espace formateur, certificats.
 * Fichier propre à ce domaine (aucun autre agent ne le modifie). Déjà enregistré dans mock/index.ts.
 * Mêmes règles que la future API (voir contract/domains/academy.ts) :
 * - un formateur ne lit / modifie que SES formations et les inscriptions à SES formations (admin : tout) ;
 * - chaque corps est revalidé avec le schéma zod du formulaire (400 + fieldErrors) ;
 * - aucun faux succès : inscription payante = EN_ATTENTE, certificat seulement si progression 100 %.
 *
 * Données de démo complémentaires : `ensureAcademySeed` (idempotente, rappelée par chaque handler pour survivre
 * à une remise à zéro de la base), sans modifier seed.ts.
 */
import {
  TRAINER_SHARE_PERCENT,
  checkCertificateIssue,
  checkCourseDeletion,
  checkTrainerPayout,
  initialEnrollmentStatus,
  nextCertificateNumber as nextCertificateNumberOf,
} from "@/domains/academy";
import { shareOf } from "@/shared/domain";
import type {
  MyEnrollmentDTO,
  TrainerCourseDTO,
  TrainerEarningsDTO,
  TrainerEnrollmentDTO,
  TrainerPayoutDTO,
  TrainerProfileDTO,
  VerifiedCertificateDTO,
} from "../../../contract/domains/academy";
import {
  adminCourseCreateSchema,
  certificateIssueSchema,
  certificateVerifySchema,
  courseCreateSchema,
  courseUpdateSchema,
  enrollSchema,
  payoutRequestSchema,
  progressSchema,
  trainerProfileSchema,
  type CourseUpdateInput,
} from "../../../contract/domains/academy.schemas";
import { validate } from "@/shared/validation";
import type { z } from "zod";
import { audit, commit, db, newId, type MockCourse, type MockDbData, type MockEnrollment, type MockUser } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";
import { minWithdrawal, siteCommission } from "./shared";

/* ------------------------------------------------------------------ */
/* Formes stockées propres au domaine (champs ajoutés aux collections)  */
/* ------------------------------------------------------------------ */

/** Champs propres au domaine : déclarés dans db.ts (MockCourse, MockEnrollment, MockDbData). */
type AcademyCourse = MockCourse;
type AcademyEnrollment = MockEnrollment;
type AcademyDb = MockDbData;

const DAY = 24 * 60 * 60 * 1000;
/** Part des frais d'inscription reversée au formateur (%). */
/** Part formateur : réglage de l'admin (Paramètres → Commissions → Academy), sinon 70 %. */
const trainerShare = (data: MockDbData) => siteCommission(data, "academyTrainerPercent", TRAINER_SHARE_PERCENT);
/** Version des données de démo du domaine (la changer relance ensureAcademySeed, idempotente). */
const SEED_VERSION = 2;

/* ------------------------------------------------------------------ */
/* Données de démo complémentaires                                     */
/* ------------------------------------------------------------------ */

const CURRICULA: Record<string, string[]> = {
  "CRS-AS-001": ["Bases de React et JSX", "État, effets et hooks", "Routage et rendu serveur avec Next.js", "Formulaires et accessibilité", "Déploiement et performances"],
  "CRS-AS-002": ["Python et Jupyter", "Pandas : nettoyer et explorer", "Visualisation avec Matplotlib", "Statistiques descriptives", "Premier modèle prédictif"],
  "CRS-CB-001": ["Panorama des menaces", "Sécuriser postes et messagerie", "Paiements mobiles et fraude", "Sauvegardes et continuité", "Plan de réponse aux incidents"],
  "CRS-CB-002": ["Fibre optique : principes", "Soudure et connectique", "Tests réflectométriques (OTDR)", "Baies de brassage", "VLAN et mise en service"],
};

/** Idempotente : complète la base de démonstration (modules, statut de paiement, inscriptions terminées sans certificat). */
export function ensureAcademySeed(data: MockDbData): void {
  const d = data as AcademyDb;
  if (d.academySeedVersion === SEED_VERSION) return;
  const now = Date.now();
  for (const c of data.courses as AcademyCourse[]) {
    if (!c.curriculum && CURRICULA[c.id]) c.curriculum = CURRICULA[c.id];
    if (!c.createdAt) c.createdAt = new Date(now - 90 * DAY).toISOString();
  }
  for (const e of data.enrollments as AcademyEnrollment[]) {
    if (!e.paymentStatus) e.paymentStatus = "PAYE";
    if (e.certificateId && !e.certificateIssuedAt) {
      e.certificateIssuedAt = new Date(Date.parse(e.createdAt) + 30 * DAY).toISOString();
      e.certificateMention = "Formation validée — Mention Bien";
    }
  }
  // Une inscription terminée SANS certificat par formateur : permet de tester la délivrance.
  const extra: AcademyEnrollment[] = [
    { id: "ENR-C-101", userId: "usr-test-client", studentName: "Awa Ndiaye", courseId: "CRS-AS-002", progressPercent: 100, paymentStatus: "PAYE", createdAt: new Date(now - 35 * DAY).toISOString() },
    { id: "ENR-C-102", userId: null, studentName: "Fatoumata Diouf", courseId: "CRS-CB-002", progressPercent: 100, paymentStatus: "PAYE", createdAt: new Date(now - 28 * DAY).toISOString() },
  ];
  for (const e of extra) {
    if (data.courses.some((c) => c.id === e.courseId) && !data.enrollments.some((x) => x.id === e.id)) data.enrollments.push(e);
  }
  if (!d.trainerPayouts) {
    d.trainerPayouts = data.users.some((u) => u.id === "usr-test-formateur-1")
      ? [{ id: "TPO-001", trainerId: "usr-test-formateur-1", amountFCFA: 50000, method: "WAVE", phone: "+221 77 100 00 05", status: "PAYE", requestedAt: new Date(now - 20 * DAY).toISOString(), processedAt: new Date(now - 18 * DAY).toISOString() }]
      : [];
  }
  d.academySeedVersion = SEED_VERSION;
  commit();
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

function invalid(errors: Record<string, string>): MockResponse {
  const first = Object.values(errors)[0] || "Données invalides.";
  return fail(400, first, { fieldErrors: errors });
}

function parse<S extends z.ZodTypeAny>(schema: S, body: unknown): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, body);
  return res.ok ? { data: res.data } : { error: invalid(res.errors) };
}

const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";
const courses = (ctx: MockContext) => ctx.db.courses as AcademyCourse[];
const enrollments = (ctx: MockContext) => ctx.db.enrollments as AcademyEnrollment[];

/** « 25 heures », « 36 h », « 4 semaines » → heures (0 si inconnu). */
function hoursOf(duration: string): number {
  const m = /(\d+(?:[.,]\d+)?)\s*(h|heure|hr)/i.exec(duration);
  if (m) return Math.round(Number(m[1].replace(",", ".")));
  const w = /(\d+)\s*semaine/i.exec(duration);
  if (w) return Number(w[1]) * 10;
  const j = /(\d+)\s*jour/i.exec(duration);
  if (j) return Number(j[1]) * 6;
  return 0;
}

function trainerProfileRow(data: MockDbData, userId: string) {
  return data.profiles.find((p) => p.user_id === userId && p.profile_type === "FORMATEUR");
}

/** Réglage Academy (Admin → Paramètres → Academy et certificats), sinon la valeur par défaut. */
function academySetting<T>(data: MockDbData, key: string, fallback: T): T {
  const v = (data.config?.site as { academy?: Record<string, unknown> } | null)?.academy?.[key];
  return v === undefined || v === null || v === "" ? fallback : (v as T);
}

/** Titre imprimé sous la signature : celui que le formateur emploie dans sa présentation (rien n'est deviné). */
function instructorTitleOf(data: MockDbData, ownerId?: string): string {
  const bio = String((ownerId && trainerProfileRow(data, ownerId)?.bio) || "");
  if (/\bformatrice\b/i.test(bio)) return "Formatrice";
  if (/\bformateur\b/i.test(bio)) return "Formateur";
  return "Formation SEN AURA Academy";
}
function instructorNameOf(data: MockDbData, owner: MockUser | undefined): string {
  if (!owner) return "SEN AURA Academy";
  return trainerProfileRow(data, owner.id)?.display_name || owner.fullName;
}

function toCourseDTO(c: AcademyCourse, data: MockDbData, withCounts: boolean): TrainerCourseDTO {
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

function toMyEnrollment(e: AcademyEnrollment, c: AcademyCourse): MyEnrollmentDTO {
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

function toTrainerEnrollment(e: AcademyEnrollment, data: MockDbData): TrainerEnrollmentDTO {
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

function toCertificate(e: AcademyEnrollment, data: MockDbData): VerifiedCertificateDTO {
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
function applyCourseFields(c: AcademyCourse, v: CourseUpdateInput): void {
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

function newCourse(ownerId: string, instructorName: string): AcademyCourse {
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

/** Formation lisible / modifiable par la session (propriétaire ou admin). */
function ownCourse(ctx: MockContext, id: string): { course: AcademyCourse } | { error: MockResponse } {
  const course = courses(ctx).find((c) => c.id === id);
  if (!course) return { error: fail(404, "Formation introuvable.") };
  if (!isAdmin(ctx) && course.ownerId !== ctx.user!.id) return { error: fail(403, "Cette formation appartient à un autre formateur.") };
  return { course };
}

function ownEnrollment(ctx: MockContext, id: string): { enrollment: AcademyEnrollment } | { error: MockResponse } {
  const enrollment = enrollments(ctx).find((e) => e.id === id);
  if (!enrollment) return { error: fail(404, "Inscription introuvable.") };
  const course = ctx.db.courses.find((c) => c.id === enrollment.courseId);
  if (!isAdmin(ctx) && course?.ownerId !== ctx.user!.id) return { error: fail(403, "Cet apprenant n'est pas inscrit à l'une de vos formations.") };
  return { enrollment };
}

function deleteCourse(ctx: MockContext, course: AcademyCourse): MockResponse {
  const refused = checkCourseDeletion(ctx.db.enrollments.filter((e) => e.courseId === course.id).length);
  if (refused) return fail(409, refused);
  ctx.db.courses = ctx.db.courses.filter((c) => c.id !== course.id);
  audit(ctx.user!.id, "COURSE_DELETED", course.id, course.title);
  commit();
  return ok({ id: course.id });
}

/** Numéro de certificat unique : SAT-CERT-<année>-<NNNN>. */
function nextCertificateNumber(data: MockDbData): string {
  return nextCertificateNumberOf(data.enrollments.map((e) => e.certificateId));
}

function earningsFor(ctx: MockContext, trainerId: string): TrainerEarningsDTO {
  const d = ctx.db as AcademyDb;
  const mine = courses(ctx).filter((c) => c.ownerId === trainerId);
  const byCourse = mine.map((c) => {
    const paid = enrollments(ctx).filter((e) => e.courseId === c.id && (e.paymentStatus || "PAYE") === "PAYE");
    return { courseId: c.id, title: c.title, paidEnrollments: paid.length, earnedFCFA: paid.length * shareOf(c.priceFCFA, trainerShare(ctx.db)) };
  });
  const pendingFCFA = mine.reduce(
    (sum, c) => sum + enrollments(ctx).filter((e) => e.courseId === c.id && e.paymentStatus === "EN_ATTENTE").length * shareOf(c.priceFCFA, trainerShare(ctx.db)),
    0
  );
  const payouts = (d.trainerPayouts || []).filter((p) => p.trainerId === trainerId).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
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
    payouts,
  };
}

function profileDTO(ctx: MockContext): TrainerProfileDTO | null {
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

/** Enveloppe : complète les données de démo avant chaque handler. */
const route = (r: MockRoute): MockRoute => ({
  ...r,
  handler: (ctx) => {
    ensureAcademySeed(ctx.db);
    return r.handler(ctx);
  },
});

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

const ROUTES: MockRoute[] = [
  /* ---------------- Apprenant ---------------- */
  {
    method: "POST",
    path: "/api/courses/enroll",
    auth: "user",
    handler: (ctx) => {
      const v = parse(enrollSchema, ctx.body);
      if ("error" in v) return v.error;
      const course = courses(ctx).find((c) => c.id === v.data.courseId);
      if (!course || course.status !== "PUBLIE") return fail(404, "Formation introuvable ou non publiée.");
      if (course.ownerId === ctx.user!.id) return fail(403, "Vous êtes le formateur de cette formation.");
      const existing = enrollments(ctx).find((e) => e.courseId === course.id && e.userId === ctx.user!.id);
      if (existing) return fail(409, "Vous êtes déjà inscrit à cette formation.", { enrollmentId: existing.id });

      const enrollment: AcademyEnrollment = {
        id: newId("ENR"),
        userId: ctx.user!.id,
        studentName: ctx.user!.fullName,
        courseId: course.id,
        progressPercent: 0,
        paymentStatus: initialEnrollmentStatus(course.priceFCFA),
        createdAt: new Date().toISOString(),
      };
      ctx.db.enrollments.push(enrollment);
      course.studentsEnrolled = (course.studentsEnrolled || 0) + 1;
      course.studentsCount = (course.studentsCount || 0) + 1;
      audit(ctx.user!.id, "COURSE_ENROLLED", enrollment.id, course.id);
      commit();
      return ok(
        {
          enrollmentId: enrollment.id,
          enrollment: toMyEnrollment(enrollment, course),
          message: course.priceFCFA > 0 ? "Inscription enregistrée : en attente de paiement." : "Inscription enregistrée.",
        },
        201
      );
    },
  },
  {
    method: "GET",
    path: "/api/courses/my-enrollments",
    auth: "user",
    handler: (ctx) => {
      const list = enrollments(ctx)
        .filter((e) => e.userId === ctx.user!.id)
        .map((e) => {
          const c = courses(ctx).find((x) => x.id === e.courseId);
          return c ? toMyEnrollment(e, c) : null;
        })
        .filter((e): e is MyEnrollmentDTO => !!e)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return ok({ enrollments: list, count: list.length });
    },
  },
  {
    method: "GET",
    path: "/api/certificates/verify/:certificateId",
    auth: "public",
    handler: (ctx) => {
      const v = validate(certificateVerifySchema, { certificateId: ctx.params.certificateId || "" });
      if (!v.ok) return fail(400, Object.values(v.errors)[0], { valid: false, fieldErrors: v.errors });
      const e = enrollments(ctx).find((x) => x.certificateId && x.certificateId.toUpperCase() === v.data.certificateId);
      if (!e) return fail(404, "Aucun certificat ne correspond à ce numéro.", { valid: false });
      return ok({ valid: true, certificate: toCertificate(e, ctx.db) });
    },
  },

  /* ---------------- Formateur : formations ---------------- */
  {
    method: "GET",
    path: "/api/trainer/courses",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const ownerId = isAdmin(ctx) ? ctx.query.get("ownerId") : ctx.user!.id;
      const list = courses(ctx)
        .filter((c) => !ownerId || c.ownerId === ownerId)
        .map((c) => toCourseDTO(c, ctx.db, true))
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
      return ok({ courses: list, count: list.length });
    },
  },
  {
    method: "POST",
    path: "/api/trainer/courses",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const v = parse(courseCreateSchema, ctx.body);
      if ("error" in v) return v.error;
      const owner = ctx.user!;
      const course = newCourse(owner.id, instructorNameOf(ctx.db, owner));
      applyCourseFields(course, v.data);
      ctx.db.courses.unshift(course);
      audit(owner.id, "COURSE_CREATED", course.id, course.title);
      commit();
      return ok({ course: toCourseDTO(course, ctx.db, true) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(courseUpdateSchema, ctx.body);
      if ("error" in v) return v.error;
      applyCourseFields(found.course, v.data);
      audit(ctx.user!.id, "COURSE_UPDATED", found.course.id, Object.keys(v.data).join(","));
      commit();
      return ok({ course: toCourseDTO(found.course, ctx.db, true) });
    },
  },
  {
    method: "DELETE",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      return deleteCourse(ctx, found.course);
    },
  },

  /* ---------------- Formateur : inscrits & certificats ---------------- */
  {
    method: "GET",
    path: "/api/trainer/students",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const courseId = ctx.query.get("courseId");
      if (courseId) {
        const found = ownCourse(ctx, courseId);
        if ("error" in found) return found.error;
      }
      const mine = new Set(courses(ctx).filter((c) => isAdmin(ctx) || c.ownerId === ctx.user!.id).map((c) => c.id));
      const list = enrollments(ctx)
        .filter((e) => mine.has(e.courseId) && (!courseId || e.courseId === courseId))
        .map((e) => toTrainerEnrollment(e, ctx.db))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return ok({ enrollments: list, count: list.length });
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/enrollments/:id",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownEnrollment(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(progressSchema, ctx.body);
      if ("error" in v) return v.error;
      if (found.enrollment.certificateId) return fail(409, "Certificat déjà délivré : la progression ne peut plus être modifiée.");
      found.enrollment.progressPercent = v.data.progressPercent;
      audit(ctx.user!.id, "ENROLLMENT_PROGRESS", found.enrollment.id, String(v.data.progressPercent));
      // Réglage Academy « Délivrance automatique » : certificat créé dès 100 % de progression
      const e = found.enrollment;
      if (academySetting(ctx.db, "autoIssueCertificatesOn100Percent", true) && !checkCertificateIssue(e.progressPercent, e.certificateId)) {
        e.certificateId = nextCertificateNumber(ctx.db);
        e.certificateIssuedAt = new Date().toISOString();
        e.certificateMention = "Formation validée";
        e.certificateIssuedBy = ctx.user!.id;
        audit(ctx.user!.id, "CERTIFICATE_ISSUED", e.certificateId, `${e.id} (automatique)`);
      }
      commit();
      return ok({ enrollment: toTrainerEnrollment(found.enrollment, ctx.db) });
    },
  },
  {
    method: "POST",
    path: "/api/trainer/enrollments/:id/certificate",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownEnrollment(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(certificateIssueSchema, ctx.body);
      if ("error" in v) return v.error;
      const e = found.enrollment;
      const refused = checkCertificateIssue(e.progressPercent, e.certificateId);
      if (refused) return fail(409, refused);
      e.certificateId = nextCertificateNumber(ctx.db);
      e.certificateIssuedAt = new Date().toISOString();
      e.certificateMention = v.data.mention || "Formation validée";
      e.certificateIssuedBy = ctx.user!.id;
      audit(ctx.user!.id, "CERTIFICATE_ISSUED", e.certificateId, e.id);
      commit();
      return ok({ certificate: toCertificate(e, ctx.db), enrollment: toTrainerEnrollment(e, ctx.db) }, 201);
    },
  },

  /* ---------------- Formateur : profil & honoraires ---------------- */
  {
    method: "GET",
    path: "/api/trainer/profile",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const profile = profileDTO(ctx);
      return profile ? ok({ profile }) : fail(404, "Aucun profil formateur pour ce compte.");
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/profile",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const row = trainerProfileRow(ctx.db, ctx.user!.id);
      if (!row) return fail(404, "Aucun profil formateur pour ce compte.");
      const v = parse(trainerProfileSchema, ctx.body);
      if ("error" in v) return v.error;
      const p = v.data;
      row.display_name = p.displayName;
      if (p.academyName !== undefined) row.academy_name = p.academyName || null;
      row.profession = p.domain;
      if (p.bio !== undefined) row.bio = p.bio || null;
      row.region = p.region;
      const r = row as typeof row & { data?: Record<string, unknown> };
      r.data = {
        ...(r.data || {}),
        ...(p.whatsapp !== undefined ? { whatsapp: p.whatsapp } : {}),
        ...(p.hourlyRateFCFA !== undefined ? { hourlyRateFCFA: p.hourlyRateFCFA } : {}),
        ...(p.certifications !== undefined ? { certifications: p.certifications } : {}),
        ...(p.available !== undefined ? { available: p.available } : {}),
        ...(p.avatar !== undefined ? { avatar: p.avatar } : {}),
      };
      // Le nom affiché est repris sur les fiches de SES formations.
      for (const c of courses(ctx).filter((x) => x.ownerId === ctx.user!.id)) {
        c.instructorName = p.displayName;
        c.instructor = p.displayName;
        if (p.avatar !== undefined) c.instructorAvatar = p.avatar;
      }
      audit(ctx.user!.id, "TRAINER_PROFILE_UPDATED", row.id);
      commit();
      return ok({ profile: profileDTO(ctx) });
    },
  },
  {
    method: "GET",
    path: "/api/trainer/earnings",
    auth: ["FORMATEUR"],
    handler: (ctx) => ok({ earnings: earningsFor(ctx, ctx.user!.id) }),
  },
  {
    method: "POST",
    path: "/api/trainer/payouts/request",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const v = parse(payoutRequestSchema, ctx.body);
      if ("error" in v) return v.error;
      const { balanceFCFA } = earningsFor(ctx, ctx.user!.id);
      const refusedPayout = checkTrainerPayout(v.data.amountFCFA, balanceFCFA, minWithdrawal(ctx.db));
      if (refusedPayout) {
        return invalid({ amountFCFA: v.data.amountFCFA > balanceFCFA ? `Montant supérieur au solde disponible (${balanceFCFA.toLocaleString("fr-FR")} FCFA).` : refusedPayout });
      }
      const d = ctx.db as AcademyDb;
      const payout: TrainerPayoutDTO = {
        id: newId("TPO"),
        trainerId: ctx.user!.id,
        amountFCFA: v.data.amountFCFA,
        method: v.data.method,
        phone: v.data.phone,
        status: "EN_ATTENTE",
        requestedAt: new Date().toISOString(),
      };
      d.trainerPayouts = [payout, ...(d.trainerPayouts || [])];
      audit(ctx.user!.id, "TRAINER_PAYOUT_REQUESTED", payout.id, String(payout.amountFCFA));
      commit();
      return ok({ payout }, 201);
    },
  },

  /* ---------------- Admin : catalogue ---------------- */
  {
    method: "POST",
    path: "/api/courses",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = parse(adminCourseCreateSchema, ctx.body);
      if ("error" in v) return v.error;
      const owner = v.data.ownerId ? ctx.db.users.find((u) => u.id === v.data.ownerId) : undefined;
      if (v.data.ownerId && !owner) return fail(404, "Formateur introuvable.");
      const course = newCourse(owner?.id || ctx.user!.id, instructorNameOf(ctx.db, owner));
      applyCourseFields(course, v.data);
      ctx.db.courses.unshift(course);
      audit(ctx.user!.id, "COURSE_CREATED", course.id, course.title);
      commit();
      return ok({ course: toCourseDTO(course, ctx.db, true) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(courseUpdateSchema, ctx.body);
      if ("error" in v) return v.error;
      applyCourseFields(found.course, v.data);
      audit(ctx.user!.id, "COURSE_UPDATED", found.course.id, Object.keys(v.data).join(","));
      commit();
      return ok({ course: toCourseDTO(found.course, ctx.db, true) });
    },
  },
  {
    method: "DELETE",
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const found = ownCourse(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      return deleteCourse(ctx, found.course);
    },
  },
];

export const academyRoutes: MockRoute[] = ROUTES.map(route);

// Catalogue public (GET /api/courses, socle) : modules et statuts déjà présents dès le premier affichage.
if (typeof window !== "undefined") ensureAcademySeed(db());
