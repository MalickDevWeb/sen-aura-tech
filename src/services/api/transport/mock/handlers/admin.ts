/**
 * Faux serveur — domaine f. Administration (comptes, profils, sécurité, Voir comme, visite des espaces).
 * Fichier propre à ce domaine (aucun autre agent ne le modifie). Déjà enregistré dans mock/index.ts.
 * Données de démo supplémentaires (réglages de sécurité, IP surveillées, premières entrées du journal) :
 * `ensureAdminSeed`, idempotente, appelée à l'import et avant chaque handler (survit à une remise à zéro).
 *
 * Règles : voir contract/domains/admin.ts (mêmes schémas que les formulaires → 400 + fieldErrors).
 */
import type { UserRole } from "../../../contract/types";
import {
  adminProfileStatusSchema,
  adminResetPinSchema,
  adminUserCreateSchema,
  adminUserStatusSchema,
  adminUserUpdateSchema,
  academyListQuerySchema,
  auditQuerySchema,
  enrollmentDecisionSchema,
  trainerPayoutProcessSchema,
  type AdminEnrollmentDTO,
  type AdminTrainerPayoutDTO,
  pathIdSchema,
  PRO_ROLES,
  providerVerifySchema,
  securitySettingsSchema,
  unblockIpSchema,
  type AdminProfileDTO,
  type AdminUserDTO,
  type AuditEntryDTO,
  type BlockedIpDTO,
  type SecuritySettingsDTO,
  type SpaceCandidateDTO,
  type SpaceEntryDTO,
  type SpaceType,
} from "../../../contract/domains/admin";
import { pin as pinRule, validate, type z } from "@/shared/validation";
import { audit, cleanPhone, commit, db, hashPin, newId, type MockDbData, type MockProfileRow, type MockProvider, type MockUser } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";
import { signMockToken, tokenForUser, VIEW_AS_TTL_S } from "../session";
import { toAccount } from "./shared";

/* ------------------------------------------------------------------ */
/* Données propres au domaine (stockées dans la même base simulée)     */
/* ------------------------------------------------------------------ */

interface AdminStore {
  security: SecuritySettingsDTO;
  blockedIps: BlockedIpDTO[];
  seededAt: string;
}
type AdminDb = MockDbData & { adminDomain?: AdminStore };

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

/** Ajoute (une seule fois par base) les données de démo du domaine. */
export function ensureAdminSeed(data: MockDbData = db()): AdminStore {
  const d = data as AdminDb;
  if (d.adminDomain) return d.adminDomain;
  const now = Date.now();
  const iso = (t: number) => new Date(t).toISOString();
  d.adminDomain = {
    seededAt: iso(now),
    security: { maxAttempts: 5, lockDurationMinutes: 15 },
    blockedIps: [
      { ipAddress: "41.82.147.23", reason: "6 codes PIN erronés sur le compte +221 77 100 00 09 (administrateur)", attempts: 6, status: "BLOCKED", unlocksAt: iso(now + 12 * MIN), createdAt: iso(now - 3 * MIN) },
      { ipAddress: "154.124.18.201", reason: "Balayage de numéros : 14 numéros différents testés en 2 minutes", attempts: 14, status: "BLOCKED", unlocksAt: iso(now + 9 * 60 * MIN), createdAt: iso(now - 40 * MIN) },
      { ipAddress: "196.207.230.12", reason: "3 codes PIN erronés sur le compte +221 78 432 18 90", attempts: 3, status: "WARNING", unlocksAt: null, createdAt: iso(now - 2 * 60 * MIN) },
    ],
  };
  // Premières entrées du journal : inscriptions en attente de validation (comptes TEST).
  if (!data.auditLog.some((e) => e.action === "USER_REGISTERED")) {
    for (const id of ["usr-test-pro-attente", "usr-test-vendeur-attente"]) {
      const u = data.users.find((x) => x.id === id);
      if (u) data.auditLog.push({ id: newId("AUD"), at: iso(now - (id.includes("pro") ? 3 : 2) * DAY), actorId: u.id, action: "USER_REGISTERED", targetId: u.id, details: u.role });
    }
  }
  commit();
  return d.adminDomain;
}

if (typeof window !== "undefined") {
  try {
    ensureAdminSeed();
  } catch {
    // stockage indisponible : peuplé au premier appel
  }
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

/** Revalide avec le schéma du formulaire ; réponse 400 + fieldErrors si invalide. */
function parse<S extends z.ZodTypeAny>(schema: S, input: unknown): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, input);
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

function pathId(ctx: MockContext, key: string): string | null {
  const res = pathIdSchema.safeParse(ctx.params[key] ?? "");
  return res.success ? res.data : null;
}

const PROFILE_TYPES_FOR_ROLE: Partial<Record<UserRole, MockProfileRow["profile_type"]>> = {
  PROFESSIONAL: "PROFESSIONAL",
  VENDEUR: "VENDEUR",
  FORMATEUR: "FORMATEUR",
  AMBASSADOR: "AMBASSADOR",
};

function toAdminUser(user: MockUser, data: MockDbData): AdminUserDTO {
  const partner = data.partners.find((p) => p.userId === user.id);
  return {
    ...toAccount(user),
    status: user.status,
    isTestAccount: !!user.isTestAccount,
    lastLoginAt: user.lastLoginAt ?? null,
    lockedUntil: user.lockedUntil && user.lockedUntil > Date.now() ? new Date(user.lockedUntil).toISOString() : null,
    profiles: data.profiles.filter((p) => p.user_id === user.id).map((p) => ({ type: p.profile_type, status: p.status })),
    partnerCompany: partner?.companyName ?? null,
  };
}

function toAdminProfile(row: MockProfileRow, data: MockDbData): AdminProfileDTO {
  const user = data.users.find((u) => u.id === row.user_id);
  return { ...row, full_name: user?.fullName ?? row.display_name, email: user?.email || null, phone: user?.phone ?? null };
}

const activeAdmins = (data: MockDbData) => data.users.filter((u) => u.role === "ADMIN" && u.status === "ACTIVE");

function randomPin(): string {
  for (;;) {
    const candidate = String(Math.floor(1000 + Math.random() * 9000));
    if (pinRule.safeParse(candidate).success) return candidate;
  }
}

const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

/** Active (ou crée) le profil métier d'un rôle et son abonnement. */
function activateProfileRow(data: MockDbData, user: MockUser, type: MockProfileRow["profile_type"], grantedByAdmin: boolean): MockProfileRow {
  const now = new Date().toISOString();
  let row = data.profiles.find((p) => p.user_id === user.id && p.profile_type === type);
  if (!row) {
    row = {
      id: `profile-${user.id}-${type}`,
      user_id: user.id,
      profile_type: type,
      status: "ACTIVE",
      display_name: user.fullName,
      company_name: type === "VENDEUR" ? `Boutique ${user.fullName}` : null,
      academy_name: type === "FORMATEUR" ? `Academy ${user.fullName}` : null,
      profession: null,
      bio: null,
      region: user.region,
      address: null,
      created_at: now,
      subscriptions: [],
    };
    data.profiles.push(row);
  }
  row.status = "ACTIVE";
  const latest = row.subscriptions[0];
  if (!latest) {
    row.subscriptions.unshift({
      id: newId("SUB"),
      user_profile_id: row.id,
      plan_id: grantedByAdmin ? "admin-grant" : "pending",
      plan_name: grantedByAdmin ? "Attribué par l'administration" : "Validé par l'administration",
      billing_cycle: "MONTHLY",
      price_fcfa: 0,
      payment_method: "FREE",
      status: "ACTIVE",
      expires_at: inDays(30),
      features: [],
      created_at: now,
    });
  } else if (latest.status !== "ACTIVE" && latest.status !== "TRIAL") {
    latest.status = "ACTIVE";
    latest.expires_at = inDays(30);
    if (latest.plan_id === "pending") {
      latest.plan_id = "admin-validation";
      latest.plan_name = "Validé par l'administration";
    }
  }
  return row;
}

/** Un prestataire validé apparaît sur la marketplace (non certifié tant que l'admin ne l'a pas certifié). */
function ensureProviderListing(data: MockDbData, user: MockUser, row?: MockProfileRow): void {
  if (data.providers.some((p) => p.userId === user.id)) return;
  const region = row?.region || user.region || "Dakar";
  const listing: MockProvider = {
    id: `PRO-${user.id}`,
    userId: user.id,
    fullName: user.fullName,
    name: user.fullName,
    category: (row?.profession || "Électricité") as MockProvider["category"],
    region,
    location: region,
    phone: user.phone,
    avatar: "",
    rating: 0,
    reviewsCount: 0,
    hourlyRateFCFA: 0,
    verified: false,
    skills: [],
    bio: row?.bio || "",
    completedJobs: 0,
    available: true,
  };
  data.providers.push(listing);
}

/** Valide un compte pro (rôle principal) : proApproved + profil actif + fiche prestataire. */
function approvePro(data: MockDbData, user: MockUser, grantedByAdmin: boolean): void {
  user.proApproved = true;
  user.proStatus = "ACTIF_ABONNE";
  user.proFreeTrialActive = false;
  const type = PROFILE_TYPES_FOR_ROLE[user.role];
  const row = type ? activateProfileRow(data, user, type, grantedByAdmin) : undefined;
  if (user.role === "PROFESSIONAL") ensureProviderListing(data, user, row);
}

/* ------------------------------------------------------------------ */
/* Academy (collections créées par le domaine academy)                 */
/* ------------------------------------------------------------------ */

type AcademyEnrollment = MockDbData["enrollments"][number];
type StoredTrainerPayout = NonNullable<MockDbData["trainerPayouts"]>[number] & { note?: string };

/** Collection `trainerPayouts` (alimentée par handlers/academy.ts) ; vide si absente. */
function trainerPayouts(data: MockDbData): StoredTrainerPayout[] {
  if (!data.trainerPayouts) data.trainerPayouts = [];
  return data.trainerPayouts;
}

function toAdminEnrollment(data: MockDbData, e: AcademyEnrollment): AdminEnrollmentDTO {
  const course = data.courses.find((c) => c.id === e.courseId);
  const trainer = course ? data.users.find((u) => u.id === course.ownerId) : undefined;
  const student = e.userId ? data.users.find((u) => u.id === e.userId) : undefined;
  return {
    id: e.id,
    courseId: e.courseId,
    courseTitle: course?.title ?? e.courseId,
    trainerId: course?.ownerId ?? null,
    trainerName: trainer?.fullName ?? course?.instructor ?? null,
    userId: e.userId,
    studentName: student?.fullName ?? e.studentName,
    phone: student?.phone ?? null,
    amountFCFA: Number(course?.priceFCFA) || 0,
    paymentStatus: e.paymentStatus || "PAYE",
    progressPercent: e.progressPercent ?? 0,
    certificateId: e.certificateId,
    createdAt: e.createdAt,
  };
}

function toAdminPayout(data: MockDbData, p: StoredTrainerPayout): AdminTrainerPayoutDTO {
  return { ...p, trainerName: data.users.find((u) => u.id === p.trainerId)?.fullName ?? null };
}

/* ------------------------------------------------------------------ */
/* « Parcourir les espaces »                                           */
/* ------------------------------------------------------------------ */

const SPACES: { type: SpaceType; label: string; description: string }[] = [
  { type: "CLIENT", label: "Client", description: "Devis, commandes, réservations, formations, factures et support." },
  { type: "PROFESSIONAL", label: "Prestataire Pro", description: "Missions, interventions, réalisations, portefeuille et profil certifié." },
  { type: "VENDEUR", label: "Vendeur", description: "Produits & stocks, commandes reçues (ses lignes uniquement), ventes, fiche boutique." },
  { type: "FORMATEUR", label: "Formateur", description: "Ses formations, inscrits & certifications, honoraires, profil formateur." },
  { type: "AMBASSADOR", label: "Ambassadeur", description: "Prospects, projets signés, commissions, QR code et kit marketing." },
  { type: "PARTENAIRE", label: "Partenaire", description: "Compte client rattaché à une fiche partenaire : projets, devis, commandes." },
];

function spaceCandidates(data: MockDbData, type: SpaceType): SpaceCandidateDTO[] {
  const partnerOf = (u: MockUser) => data.partners.find((p) => p.userId === u.id);
  const users = data.users.filter((u) => {
    if (u.role === "ADMIN" || u.status !== "ACTIVE") return false;
    if (type === "PARTENAIRE") return !!partnerOf(u);
    if (type === "CLIENT") return u.role === "CLIENT" && !partnerOf(u);
    return u.role === type;
  });
  return users
    .map((u) => {
      const partner = partnerOf(u);
      const row = data.profiles.find((p) => p.user_id === u.id && p.profile_type === (PROFILE_TYPES_FOR_ROLE[u.role] ?? ""));
      const pending = PRO_ROLES.includes(u.role) && !u.proApproved;
      return {
        userId: u.id,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        isTestAccount: !!u.isTestAccount,
        pending,
        detail: partner?.companyName || row?.company_name || row?.academy_name || row?.profession || u.region || null,
        createdAt: u.createdAt,
      };
    })
    .sort((a, b) => Number(b.isTestAccount) - Number(a.isTestAccount) || Number(a.pending) - Number(b.pending) || a.createdAt.localeCompare(b.createdAt))
    .map(({ createdAt: _c, ...c }) => c);
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

const ADMIN: UserRole[] = ["ADMIN"];

/** Enveloppe : données du domaine présentes avant chaque handler. */
const withSeed = (handler: MockRoute["handler"]): MockRoute["handler"] => (ctx) => {
  ensureAdminSeed(ctx.db);
  return handler(ctx);
};

export const adminRoutes: MockRoute[] = [
  /* ---------------- Comptes ---------------- */
  {
    method: "GET",
    path: "/api/db/users",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const role = ctx.query.get("role");
      const q = (ctx.query.get("q") || "").trim().toLowerCase().slice(0, 60);
      const digits = q.replace(/\D/g, "");
      const users = ctx.db.users
        .filter((u) => !role || u.role === role)
        .filter((u) => !q || u.fullName.toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q) || (digits.length >= 3 && u.cleanPhone.includes(digits)))
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((u) => toAdminUser(u, ctx.db));
      return ok({ users });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/users",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(adminUserCreateSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const input = parsed.data;
      const phone = cleanPhone(input.phone);
      if (ctx.db.users.some((u) => u.cleanPhone === phone)) {
        return fail(409, "Ce numéro est déjà associé à un compte.", { fieldErrors: { phone: "Ce numéro est déjà associé à un compte." } });
      }
      if (input.email && ctx.db.users.some((u) => (u.email || "").toLowerCase() === input.email)) {
        return fail(409, "Cette adresse e-mail est déjà utilisée.", { fieldErrors: { email: "Cette adresse e-mail est déjà utilisée." } });
      }
      const initialPin = randomPin();
      const user: MockUser = {
        id: newId("USR"),
        phone: input.phone,
        cleanPhone: phone,
        email: input.email || "",
        fullName: input.fullName,
        role: input.role,
        region: input.region || "Dakar",
        pinHash: hashPin(initialPin),
        status: "ACTIVE",
        failedAttempts: 0,
        lockedUntil: null,
        createdAt: new Date().toISOString(),
      };
      ctx.db.users.push(user);
      if (PRO_ROLES.includes(user.role)) approvePro(ctx.db, user, true);
      else if (user.role === "AMBASSADOR") activateProfileRow(ctx.db, user, "AMBASSADOR", true);
      audit(ctx.user!.id, "USER_CREATED_BY_ADMIN", user.id, user.role);
      commit();
      return ok({ user: toAdminUser(user, ctx.db), initialPin }, 201);
    }),
  },
  {
    method: "PUT",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const target = id ? ctx.db.users.find((u) => u.id === id) : undefined;
      if (!target) return fail(404, "Compte introuvable.");
      const parsed = parse(adminUserUpdateSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const input = parsed.data;
      const admin = ctx.user!;

      if (input.role && input.role !== target.role) {
        if (target.id === admin.id) return fail(403, "Vous ne pouvez pas modifier le rôle de votre propre compte.");
        if (target.role === "ADMIN" && activeAdmins(ctx.db).length <= 1) return fail(403, "Impossible de retirer le dernier administrateur.");
        const previous = target.role;
        target.role = input.role;
        if (PRO_ROLES.includes(input.role)) approvePro(ctx.db, target, true);
        else {
          if (input.role === "AMBASSADOR") activateProfileRow(ctx.db, target, "AMBASSADOR", true);
          target.proStatus = undefined;
          target.proApproved = undefined;
          target.proFreeTrialActive = undefined;
        }
        audit(admin.id, "USER_ROLE_CHANGED", target.id, `${previous} → ${input.role}`);
      }
      if (input.email !== undefined && input.email !== (target.email || undefined)) {
        if (input.email && ctx.db.users.some((u) => u.id !== target.id && (u.email || "").toLowerCase() === input.email)) {
          return fail(409, "Cette adresse e-mail est déjà utilisée.", { fieldErrors: { email: "Cette adresse e-mail est déjà utilisée." } });
        }
        target.email = input.email || "";
      }
      if (input.fullName) target.fullName = input.fullName;
      if (input.region) target.region = input.region;
      if (input.fullName || input.email !== undefined || input.region) audit(admin.id, "USER_UPDATED_BY_ADMIN", target.id);
      commit();
      return ok({ user: toAdminUser(target, ctx.db) });
    }),
  },
  {
    method: "DELETE",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const index = id ? ctx.db.users.findIndex((u) => u.id === id) : -1;
      if (index < 0) return fail(404, "Compte introuvable.");
      const target = ctx.db.users[index];
      if (target.id === ctx.user!.id) return fail(403, "Vous ne pouvez pas supprimer votre propre compte.");
      if (target.role === "ADMIN" && activeAdmins(ctx.db).length <= 1) return fail(403, "Impossible de supprimer le dernier administrateur.");
      ctx.db.users.splice(index, 1);
      ctx.db.profiles = ctx.db.profiles.filter((p) => p.user_id !== target.id);
      audit(ctx.user!.id, "USER_DELETED", target.id, `${target.fullName} (${target.role})`);
      commit();
      return ok();
    }),
  },
  {
    method: "PUT",
    path: "/api/admin/users/:phone/status",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const phone = cleanPhone(ctx.params.phone || "");
      const target = phone.length === 9 ? ctx.db.users.find((u) => u.cleanPhone === phone) : undefined;
      if (!target) return fail(404, "Aucun compte pour ce numéro.");
      const parsed = parse(adminUserStatusSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const { status } = parsed.data;
      if (target.id === ctx.user!.id) return fail(403, "Vous ne pouvez pas modifier le statut de votre propre compte.");
      if (status === "SUSPENDED") {
        if (target.role === "ADMIN" && activeAdmins(ctx.db).length <= 1) return fail(403, "Impossible de suspendre le dernier administrateur.");
        target.status = "SUSPENDED";
      } else {
        target.status = "ACTIVE";
        if (PRO_ROLES.includes(target.role)) {
          if (status === "ACTIVE") approvePro(ctx.db, target, false);
          else {
            target.proApproved = false;
            target.proStatus = "EN_ATTENTE";
          }
        }
      }
      audit(ctx.user!.id, "USER_STATUS_CHANGED", target.id, status);
      commit();
      return ok({ user: toAdminUser(target, ctx.db) });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/users/reset-pin",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(adminResetPinSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const phone = cleanPhone(parsed.data.phone);
      const target = ctx.db.users.find((u) => u.cleanPhone === phone);
      if (!target) return fail(404, "Aucun compte n'est associé à ce numéro.", { fieldErrors: { phone: "Aucun compte n'est associé à ce numéro." } });
      const newPin = parsed.data.newPin || randomPin();
      target.pinHash = hashPin(newPin);
      target.failedAttempts = 0;
      target.lockedUntil = null;
      audit(ctx.user!.id, "PIN_RESET_BY_ADMIN", target.id);
      commit();
      return ok({ account: toAccount(target), newPin });
    }),
  },

  /* ---------------- Profils métier ---------------- */
  {
    method: "GET",
    path: "/api/admin/profiles",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const rank = (s: string) => (s === "PENDING" ? 0 : s === "SUSPENDED" ? 1 : 2);
      const profiles = ctx.db.profiles
        .slice()
        .sort((a, b) => rank(a.status) - rank(b.status) || b.created_at.localeCompare(a.created_at))
        .map((p) => toAdminProfile(p, ctx.db));
      return ok({ profiles });
    }),
  },
  {
    method: "PUT",
    path: "/api/admin/profiles/:id/status",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const row = id ? ctx.db.profiles.find((p) => p.id === id) : undefined;
      if (!row) return fail(404, "Profil introuvable.");
      const parsed = parse(adminProfileStatusSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const { status } = parsed.data;
      const user = ctx.db.users.find((u) => u.id === row.user_id);
      if (!user) return fail(404, "Titulaire du profil introuvable.");
      const isMainRole = (user.role as string) === row.profile_type;
      const latest = row.subscriptions[0];

      if (status === "ACTIVE") {
        activateProfileRow(ctx.db, user, row.profile_type, false);
        if (isMainRole && PRO_ROLES.includes(user.role)) approvePro(ctx.db, user, false);
      } else if (status === "SUSPENDED") {
        row.status = "SUSPENDED";
        if (latest) latest.status = "SUSPENDED";
        if (isMainRole && PRO_ROLES.includes(user.role)) {
          user.proApproved = false;
          user.proStatus = "SUSPENDU";
        }
      } else {
        row.status = "PENDING";
        if (latest) {
          latest.status = "PENDING_PAYMENT";
          latest.expires_at = null;
        }
        if (isMainRole && PRO_ROLES.includes(user.role)) {
          user.proApproved = false;
          user.proStatus = "EN_ATTENTE";
        }
      }
      audit(ctx.user!.id, "PROFILE_STATUS_CHANGED", user.id, `${row.profile_type} → ${status}`);
      commit();
      return ok({ profile: toAdminProfile(row, ctx.db), user: toAdminUser(user, ctx.db) });
    }),
  },
  {
    method: "DELETE",
    path: "/api/admin/profiles/:id",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const row = id ? ctx.db.profiles.find((p) => p.id === id) : undefined;
      if (!row) return fail(404, "Profil introuvable.");
      ctx.db.profiles = ctx.db.profiles.filter((p) => p.id !== row.id);
      audit(ctx.user!.id, "PROFILE_DELETED", row.user_id, row.profile_type);
      commit();
      return ok();
    }),
  },

  /* ---------------- Sécurité & pare-feu ---------------- */
  {
    method: "GET",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    handler: withSeed((ctx) => ok({ settings: ensureAdminSeed(ctx.db).security })),
  },
  {
    method: "POST",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(securitySettingsSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const store = ensureAdminSeed(ctx.db);
      store.security = { maxAttempts: parsed.data.maxAttempts, lockDurationMinutes: parsed.data.lockDurationMinutes };
      audit(ctx.user!.id, "SECURITY_SETTINGS_UPDATED", undefined, `${store.security.maxAttempts} essais / ${store.security.lockDurationMinutes} min`);
      commit();
      return ok({ settings: store.security });
    }),
  },
  {
    method: "GET",
    path: "/api/admin/security/blocked-ips",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const now = Date.now();
      const blockedIps = ensureAdminSeed(ctx.db).blockedIps.filter((b) => !b.unlocksAt || Date.parse(b.unlocksAt) > now);
      return ok({ blockedIps });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/security/unblock",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(unblockIpSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const store = ensureAdminSeed(ctx.db);
      const before = store.blockedIps.length;
      store.blockedIps = store.blockedIps.filter((b) => b.ipAddress !== parsed.data.ip);
      if (store.blockedIps.length === before) return fail(404, "Cette adresse n'est pas dans la liste.");
      audit(ctx.user!.id, "IP_UNBLOCKED", undefined, parsed.data.ip);
      commit();
      return ok();
    }),
  },

  /* ---------------- Prestataires ---------------- */
  {
    method: "PUT",
    path: "/api/admin/providers/:id/verify",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const provider = id ? ctx.db.providers.find((p) => p.id === id) : undefined;
      if (!provider) return fail(404, "Prestataire introuvable.");
      const parsed = parse(providerVerifySchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      provider.verified = parsed.data.verified;
      audit(ctx.user!.id, parsed.data.verified ? "PROVIDER_VERIFIED" : "PROVIDER_UNVERIFIED", provider.userId || provider.id, provider.fullName);
      commit();
      return ok({ provider });
    }),
  },

  /* ---------------- Academy : encaissements et retraits formateurs ---------------- */
  {
    method: "GET",
    path: "/api/admin/academy/enrollments",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(academyListQuerySchema, { status: ctx.query.get("status") ?? undefined });
      if ("error" in parsed) return parsed.error;
      const status = parsed.data.status ?? "EN_ATTENTE";
      const enrollments = (ctx.db.enrollments as AcademyEnrollment[])
        .filter((e) => status === "ALL" || (e.paymentStatus || "PAYE") === status)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((e) => toAdminEnrollment(ctx.db, e));
      return ok({ enrollments });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/academy/enrollments/:id/decision",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const list = ctx.db.enrollments as AcademyEnrollment[];
      const enrollment = id ? list.find((e) => e.id === id) : undefined;
      if (!enrollment) return fail(404, "Inscription introuvable.");
      const parsed = parse(enrollmentDecisionSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      if ((enrollment.paymentStatus || "PAYE") !== "EN_ATTENTE") return fail(409, "Cette inscription n'est pas en attente de paiement.");
      if (parsed.data.decision === "VALIDER") {
        enrollment.paymentStatus = "PAYE";
        audit(ctx.user!.id, "ENROLLMENT_PAID", enrollment.userId ?? undefined, `${enrollment.id} · ${enrollment.courseId}`);
        commit();
        return ok({ enrollment: toAdminEnrollment(ctx.db, enrollment) });
      }
      ctx.db.enrollments = list.filter((e) => e.id !== enrollment.id);
      audit(ctx.user!.id, "ENROLLMENT_REFUSED", enrollment.userId ?? undefined, `${enrollment.id} · ${enrollment.courseId}`);
      commit();
      return ok({ enrollment: null });
    }),
  },
  {
    method: "GET",
    path: "/api/admin/academy/payouts",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(academyListQuerySchema, { status: ctx.query.get("status") ?? undefined });
      if ("error" in parsed) return parsed.error;
      const status = parsed.data.status ?? "EN_ATTENTE";
      const payouts = trainerPayouts(ctx.db)
        .filter((p) => status === "ALL" || p.status === status)
        .slice()
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map((p) => toAdminPayout(ctx.db, p));
      return ok({ payouts });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/academy/payouts/:id/process",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const payout = id ? trainerPayouts(ctx.db).find((p) => p.id === id) : undefined;
      if (!payout) return fail(404, "Demande de retrait introuvable.");
      const parsed = parse(trainerPayoutProcessSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      if (payout.status !== "EN_ATTENTE") return fail(409, "Cette demande a déjà été traitée.");
      payout.status = parsed.data.decision;
      payout.processedAt = new Date().toISOString();
      if (parsed.data.note) payout.note = parsed.data.note;
      audit(
        ctx.user!.id,
        parsed.data.decision === "PAYE" ? "TRAINER_PAYOUT_PAID" : "TRAINER_PAYOUT_REJECTED",
        payout.trainerId,
        [`${payout.amountFCFA} FCFA`, parsed.data.note].filter(Boolean).join(" — ")
      );
      commit();
      return ok({ payout: toAdminPayout(ctx.db, payout) });
    }),
  },

  /* ---------------- Journal d'audit ---------------- */
  {
    method: "GET",
    path: "/api/admin/audit-log",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(auditQuerySchema, {
        limit: ctx.query.get("limit") ?? undefined,
        action: ctx.query.get("action") ?? undefined,
      });
      if ("error" in parsed) return parsed.error;
      const limit = parsed.data.limit ?? 100;
      const nameOf = (id?: string) => (id ? ctx.db.users.find((u) => u.id === id)?.fullName ?? null : null);
      const entries: AuditEntryDTO[] = ctx.db.auditLog
        .filter((e) => !parsed.data.action || e.action === parsed.data.action)
        .slice()
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, limit)
        .map((e) => ({ ...e, actorName: nameOf(e.actorId), targetName: nameOf(e.targetId) }));
      return ok({ entries });
    }),
  },

  /* ---------------- Parcourir les espaces / Voir comme ---------------- */
  {
    method: "GET",
    path: "/api/admin/spaces",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const spaces: SpaceEntryDTO[] = SPACES.map((s) => ({ ...s, candidates: spaceCandidates(ctx.db, s.type) }));
      return ok({ spaces });
    }),
  },
  {
    // Déclarée AVANT « /view-as/:userId » pour que « stop » ne soit pas pris pour un identifiant.
    method: "POST",
    path: "/api/admin/view-as/stop",
    auth: "user",
    allowReadOnly: true,
    handler: withSeed((ctx) => {
      const session = ctx.session!;
      if (!session.readOnly || !session.impersonatedBy) return fail(400, "Aucune consultation en cours.");
      const admin = ctx.db.users.find((u) => u.id === session.impersonatedBy);
      if (!admin || admin.role !== "ADMIN" || admin.status !== "ACTIVE") return fail(403, "Session administrateur d'origine invalide.");
      audit(admin.id, "VIEW_AS_STOP", session.sub);
      commit();
      return ok({ account: toAccount(admin), token: tokenForUser(admin) });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/view-as/:userId",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const admin = ctx.user!;
      if (ctx.session?.role !== "ADMIN") return fail(403, "Accès réservé aux administrateurs.");
      const id = pathId(ctx, "userId");
      const target = id ? ctx.db.users.find((u) => u.id === id) : undefined;
      if (!target) return fail(404, "Compte introuvable.");
      if (target.id === admin.id) return fail(400, "Vous êtes déjà connecté à votre propre espace.");
      if (target.role === "ADMIN") return fail(403, "La consultation de l'espace d'un autre administrateur n'est pas autorisée.");
      if (target.status !== "ACTIVE") return fail(409, "Ce compte est suspendu : son espace ne peut pas être consulté.");
      const token = signMockToken(
        { sub: target.id, role: target.role, activeProfile: target.role, phone: target.phone, readOnly: true, impersonatedBy: admin.id },
        VIEW_AS_TTL_S
      );
      audit(admin.id, "VIEW_AS_START", target.id, target.role);
      commit();
      return ok({
        token,
        account: toAccount(target),
        activeProfile: target.role,
        readOnly: true,
        impersonatedBy: admin.id,
        expiresAt: new Date(Date.now() + VIEW_AS_TTL_S * 1000).toISOString(),
      });
    }),
  },
];
