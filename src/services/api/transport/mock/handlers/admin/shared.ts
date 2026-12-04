/** Faux serveur (admin) : données et outils communs aux routes du domaine. */
import type { UserRole } from "../../../../contract/types";
import {
  type AdminEnrollmentDTO,
  pathIdSchema,
  PRO_ROLES,
  type AdminProfileDTO,
  type AdminUserDTO,
  type BlockedIpDTO,
  type SecuritySettingsDTO,
  type SpaceCandidateDTO,
  type SpaceType,
} from "../../../../contract/domains/admin";
import { pin as pinRule, validate, type z } from "@/shared/validation";
import { commit, db, newId, type MockDbData, type MockProfileRow, type MockProvider, type MockUser } from "../../db";
import { fail, type MockContext, type MockResponse, type MockRoute } from "../../router";
import { toAccount } from "../shared";
import { isTrialRequest } from "../../../../contract/domains/abonnements";
import { findPlan } from "../../seed/plans";
import { trialAlreadyUsed } from "../abonnements";

/* ------------------------------------------------------------------ */
/* Données propres au domaine (stockées dans la même base simulée)     */
/* ------------------------------------------------------------------ */

export interface AdminStore {
  security: SecuritySettingsDTO;
  blockedIps: BlockedIpDTO[];
  seededAt: string;
}
export type AdminDb = MockDbData & { adminDomain?: AdminStore };

export const MIN = 60 * 1000;
export const DAY = 24 * 60 * MIN;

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
      {
        ipAddress: "41.82.147.23",
        reason: "6 codes PIN erronés sur le compte +221 77 100 00 09 (administrateur)",
        attempts: 6,
        status: "BLOCKED",
        unlocksAt: iso(now + 12 * MIN),
        createdAt: iso(now - 3 * MIN),
      },
      {
        ipAddress: "154.124.18.201",
        reason: "Balayage de numéros : 14 numéros différents testés en 2 minutes",
        attempts: 14,
        status: "BLOCKED",
        unlocksAt: iso(now + 9 * 60 * MIN),
        createdAt: iso(now - 40 * MIN),
      },
      {
        ipAddress: "196.207.230.12",
        reason: "3 codes PIN erronés sur le compte +221 78 432 18 90",
        attempts: 3,
        status: "WARNING",
        unlocksAt: null,
        createdAt: iso(now - 2 * 60 * MIN),
      },
    ],
  };
  // Premières entrées du journal : inscriptions en attente de validation (comptes TEST).
  if (!data.auditLog.some((e) => e.action === "USER_REGISTERED")) {
    for (const id of ["usr-test-pro-attente", "usr-test-vendeur-attente"]) {
      const u = data.users.find((x) => x.id === id);
      if (u)
        data.auditLog.push({
          id: newId("AUD"),
          at: iso(now - (id.includes("pro") ? 3 : 2) * DAY),
          actorId: u.id,
          action: "USER_REGISTERED",
          targetId: u.id,
          details: u.role,
        });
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
export function parse<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown,
): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, input);
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

export function pathId(ctx: MockContext, key: string): string | null {
  const res = pathIdSchema.safeParse(ctx.params[key] ?? "");
  return res.success ? res.data : null;
}

export const PROFILE_TYPES_FOR_ROLE: Partial<Record<UserRole, MockProfileRow["profile_type"]>> = {
  PROFESSIONAL: "PROFESSIONAL",
  VENDEUR: "VENDEUR",
  FORMATEUR: "FORMATEUR",
  AMBASSADOR: "AMBASSADOR",
};

export function toAdminUser(user: MockUser, data: MockDbData): AdminUserDTO {
  const partner = data.partners.find((p) => p.userId === user.id);
  return {
    ...toAccount(user),
    status: user.status,
    isTestAccount: !!user.isTestAccount,
    lastLoginAt: user.lastLoginAt ?? null,
    lockedUntil: user.lockedUntil && user.lockedUntil > Date.now() ? new Date(user.lockedUntil).toISOString() : null,
    profiles: data.profiles
      .filter((p) => p.user_id === user.id)
      .map((p) => ({ type: p.profile_type, status: p.status })),
    partnerCompany: partner?.companyName ?? null,
    ...(user.anonymizedAt ? { anonymizedAt: user.anonymizedAt } : {}),
  };
}

export function toAdminProfile(row: MockProfileRow, data: MockDbData): AdminProfileDTO {
  const user = data.users.find((u) => u.id === row.user_id);
  return {
    ...row,
    full_name: user?.fullName ?? row.display_name,
    email: user?.email || null,
    phone: user?.phone ?? null,
  };
}

export const activeAdmins = (data: MockDbData) =>
  data.users.filter((u) => u.role === "ADMIN" && u.status === "ACTIVE" && !u.anonymizedAt);

export function randomPin(): string {
  for (;;) {
    const candidate = String(Math.floor(1000 + Math.random() * 9000));
    if (pinRule.safeParse(candidate).success) return candidate;
  }
}

export const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

/** Demande d'essai en attente, formule avec jours d'essai, et aucun essai déjà eu pour ce profil. */
const startsTrial = (row: MockProfileRow, s: MockProfileRow["subscriptions"][number]) =>
  isTrialRequest(s) && (findPlan(s.plan_id, row.profile_type)?.trialDays ?? 0) > 0 && !trialAlreadyUsed(row, s);

/** Active (ou crée) le profil métier d'un rôle et son abonnement. */
export function activateProfileRow(
  data: MockDbData,
  user: MockUser,
  type: MockProfileRow["profile_type"],
  grantedByAdmin: boolean,
): MockProfileRow {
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
  } else if (startsTrial(row, latest)) {
    // Essai demandé : il démarre à la validation du profil (ProfilValide), pour les jours d'essai de la formule.
    latest.status = "TRIAL";
    latest.trial_ends_at = inDays(findPlan(latest.plan_id, type)!.trialDays);
    latest.expires_at = null;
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
export function ensureProviderListing(data: MockDbData, user: MockUser, row?: MockProfileRow): void {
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
export function approvePro(data: MockDbData, user: MockUser, grantedByAdmin: boolean): void {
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

export type AcademyEnrollment = MockDbData["enrollments"][number];

export function toAdminEnrollment(data: MockDbData, e: AcademyEnrollment): AdminEnrollmentDTO {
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

/* ------------------------------------------------------------------ */
/* « Parcourir les espaces »                                           */
/* ------------------------------------------------------------------ */

export const SPACES: { type: SpaceType; label: string; description: string }[] = [
  { type: "CLIENT", label: "Client", description: "Devis, commandes, réservations, formations, factures et support." },
  {
    type: "PROFESSIONAL",
    label: "Prestataire Pro",
    description: "Missions, interventions, réalisations, portefeuille et profil certifié.",
  },
  {
    type: "VENDEUR",
    label: "Vendeur",
    description: "Produits & stocks, commandes reçues (ses lignes uniquement), ventes, fiche boutique.",
  },
  {
    type: "FORMATEUR",
    label: "Formateur",
    description: "Ses formations, inscrits & certifications, honoraires, profil formateur.",
  },
  {
    type: "AMBASSADOR",
    label: "Ambassadeur",
    description: "Prospects, projets signés, commissions, QR code et kit marketing.",
  },
  {
    type: "PARTENAIRE",
    label: "Partenaire",
    description: "Compte client rattaché à une fiche partenaire : projets, devis, commandes.",
  },
];

export function spaceCandidates(data: MockDbData, type: SpaceType): SpaceCandidateDTO[] {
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
      const row = data.profiles.find(
        (p) => p.user_id === u.id && p.profile_type === (PROFILE_TYPES_FOR_ROLE[u.role] ?? ""),
      );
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
    .sort(
      (a, b) =>
        Number(b.isTestAccount) - Number(a.isTestAccount) ||
        Number(a.pending) - Number(b.pending) ||
        a.createdAt.localeCompare(b.createdAt),
    )
    .map(({ createdAt: _c, ...c }) => c);
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export const ADMIN: UserRole[] = ["ADMIN"];

/** Enveloppe : données du domaine présentes avant chaque handler. */
export const withSeed =
  (handler: MockRoute["handler"]): MockRoute["handler"] =>
  (ctx) => {
    ensureAdminSeed(ctx.db);
    return handler(ctx);
  };
