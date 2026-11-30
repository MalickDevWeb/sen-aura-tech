/**
 * Faux serveur — domaine d. Espace client, espace prestataire.
 * Mêmes règles que la future API (voir contract/domains/workspace.ts) :
 * - /api/client/* : uniquement les données de l'utilisateur du jeton ;
 * - /api/pro/*    : rôle PROFESSIONAL, profil validé, SA fiche / SES missions / SES réalisations / SES retraits ;
 * - chaque écriture revalide le corps avec le schéma zod du contrat (400 + fieldErrors).
 * Données de démo supplémentaires : `ensureWorkspaceSeed` (idempotente, rejouée après une remise à zéro).
 */
import type { z } from "zod";
import { validate } from "@/shared/validation";
import type { BookingDTO } from "../../../contract/types";
import {
  WORKSPACE_LIMITS,
  portfolioSchema,
  portfolioUpdateSchema,
  proBookingStatusSchema,
  proMissionStatusSchema,
  proPayoutSchema,
  proProfileSchema,
  proProfileUpdateSchema,
  type ClientCourseDTO,
  type ClientStatsDTO,
  type PortfolioItemDTO,
  type ProEarningsDTO,
  type ProMissionDTO,
  type ProMissionStatus,
  type ProPayoutDTO,
  type ProProfileDTO,
  type ProProfileUpdateInput,
  type ProStatsDTO,
} from "../../../contract/domains/workspace";
import {
  audit,
  commit,
  newId,
  type MockDbData,
  type MockMission,
  type MockPortfolioItem,
  type MockProPayout,
  type MockProvider,
  type MockUser,
} from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";

/* ------------------------------------------------------------------ */
/* Formes stockées étendues (champs facultatifs propres au domaine)    */
/* ------------------------------------------------------------------ */

// Champs propres au domaine : déclarés dans db.ts (MockMission, MockProvider, MockPortfolioItem, MockProPayout).
type MissionStep = NonNullable<MockMission["step"]>;
type WsMission = MockMission;
type WsProvider = MockProvider;
type WsPortfolio = MockPortfolioItem;
type WsPayout = MockProPayout;
type WsDb = MockDbData & { __workspaceSeed?: number };

const missionsOf = (db: MockDbData) => db.missions as WsMission[];
const providersOf = (db: MockDbData) => db.providers as WsProvider[];
const portfolioOf = (db: MockDbData) => db.portfolio as WsPortfolio[];
const payoutsOf = (db: MockDbData) => db.proPayouts as WsPayout[];

/* ------------------------------------------------------------------ */
/* Données de démo complémentaires (idempotent)                        */
/* ------------------------------------------------------------------ */

const WORKSPACE_SEED_VERSION = 2;
const DAY = 24 * 3600 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();

export function ensureWorkspaceSeed(db: MockDbData): void {
  const wdb = db as WsDb;
  if (wdb.__workspaceSeed === WORKSPACE_SEED_VERSION) return;

  const pro = db.users.find((u) => u.id === "usr-test-pro");
  const moussa = providersOf(db).find((p) => p.userId === "usr-test-pro");
  if (moussa) {
    moussa.coverageAreas ??= ["Dakar", "Grand Yoff", "Sacré-Cœur", "Pikine", "Guédiawaye"];
    moussa.isOnline ??= true;
  }
  providersOf(db).forEach((p) => {
    p.isOnline ??= p.available;
  });

  const missions = missionsOf(db);
  for (const m of missions) {
    if (m.status === "TERMINEE" && !m.completedAt) m.completedAt = m.scheduledAt;
    if (m.status !== "NOUVELLE" && m.proUserId && !m.acceptedAt) m.acceptedAt = new Date(Date.parse(m.createdAt) + 6 * 3600 * 1000).toISOString();
    if (m.status === "EN_COURS" && !m.step) m.step = "TRAVAUX_EN_COURS";
  }

  // Historique de missions terminées du prestataire TEST : gains cohérents avec ses retraits (150 000 payés + 40 000 en attente).
  if (pro && !missions.some((m) => m.id === "MIS-D-101")) {
    const base = { proId: "PRO-MD-001", proUserId: pro.id, category: "Électricité", region: "Dakar", status: "TERMINEE" as const };
    missions.push(
      { ...base, id: "MIS-D-101", clientId: "ext-client-11", clientName: "Résidence Les Filaos", clientPhone: "+221 77 612 40 18", title: "Installation d'un inverseur de source pour groupe électrogène", description: "Inverseur automatique 63 A et raccordement du groupe de 20 kVA.", address: "Ouakam, Dakar", budgetFCFA: 120000, scheduledAt: daysAgo(50), createdAt: daysAgo(56), acceptedAt: daysAgo(55), completedAt: daysAgo(50), technicianReport: "Inverseur posé et testé, basculement en 8 s." },
      { ...base, id: "MIS-D-102", clientId: "ext-client-12", clientName: "Immeuble Ndiaye Frères", clientPhone: "+221 76 330 98 12", title: "Mise à la terre d'un immeuble R+3", description: "Piquets de terre, barrette de coupure et mesure de la résistance.", address: "Grand Yoff, Dakar", budgetFCFA: 95000, scheduledAt: daysAgo(75), createdAt: daysAgo(80), acceptedAt: daysAgo(79), completedAt: daysAgo(75), technicianReport: "Résistance mesurée : 12 Ω. Rapport remis au syndic." },
      { ...base, id: "MIS-D-103", clientId: "ext-client-13", clientName: "Restaurant Le Djoloff", clientPhone: "+221 33 824 61 70", title: "Dépannage du tableau de la cuisine", description: "Disjoncteur différentiel qui déclenche en service.", address: "Fann Hock, Dakar", budgetFCFA: 35000, scheduledAt: daysAgo(15), createdAt: daysAgo(16), acceptedAt: daysAgo(16), completedAt: daysAgo(15), technicianReport: "Four défectueux isolé, différentiel remplacé." }
    );
  }

  // Réservation Marketplace en attente de réponse du prestataire TEST (onglet « Réservations »).
  if (moussa && !db.bookings.some((b) => b.id === "RES-D-101")) {
    db.bookings.unshift({
      id: "RES-D-101",
      clientId: "usr-test-partenaire",
      clientName: "Mariama Diallo",
      clientPhone: "+221 77 100 00 08",
      proId: moussa.id,
      proName: moussa.fullName,
      proCategory: moussa.category,
      date: new Date(Date.now() + 5 * DAY).toISOString().slice(0, 10),
      time: "09:30",
      region: "Dakar",
      address: "Teranga Digital, Mermoz, Dakar",
      description: "Ajout de 6 prises ondulées et d'un éclairage de secours dans la salle de réunion.",
      estimatedFCFA: 70000,
      status: "EN_ATTENTE",
      createdAt: daysAgo(0),
    });
  }

  portfolioOf(db).forEach((p) => {
    p.isActive ??= true;
    p.location ??= p.id === "PF-001" ? "Ngor, Dakar" : p.id === "PF-002" ? "Diamniadio" : "";
    p.specialty ??= "Domotique & Électricité Bâtiment";
    if (p.id === "PF-001") p.estimatedCostFCFA ??= 1250000;
    if (p.id === "PF-002") p.estimatedCostFCFA ??= 2400000;
  });

  wdb.__workspaceSeed = WORKSPACE_SEED_VERSION;
  commit();
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const byDateDesc = <T extends { createdAt?: string }>(a: T, b: T) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0);

/** 400 avec une erreur par champ (même format que les formulaires). */
function parseBody<S extends z.ZodTypeAny>(schema: S, body: unknown): { ok: true; data: z.output<S> } | { ok: false; res: MockResponse } {
  const res = validate(schema, body);
  if (res.ok) return { ok: true, data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { ok: false, res: fail(400, first, { fieldErrors: res.errors }) };
}

const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

/** Profil Prestataire validé (même règle que le bandeau « en attente » de l'espace). */
function proIsActive(user: MockUser): boolean {
  if (user.status === "SUSPENDED") return false;
  if (user.proStatus === "ESSAI_GRATUIT") return !!user.trialExpiresAt && Date.parse(user.trialExpiresAt) > Date.now();
  return user.proApproved === true || user.proStatus === "ACTIF_ABONNE" || user.proStatus === "ACTIVE";
}

const PENDING_MESSAGE =
  "Votre profil Prestataire est en attente de validation par l'équipe SEN AURA TECH : cette fonction sera disponible dès son activation.";

/** Garde des routes /api/pro/* (hors lecture de la fiche). Renvoie une réponse d'erreur ou null. */
function guardActivePro(ctx: MockContext): MockResponse | null {
  if (isAdmin(ctx)) return null;
  if (!ctx.user || !proIsActive(ctx.user)) return fail(403, PENDING_MESSAGE, { code: "PRO_PENDING" });
  return null;
}

const providerOfUser = (db: MockDbData, userId: string) => providersOf(db).find((p) => p.userId === userId);

/* ---------------- Missions ---------------- */

function missionStatus(m: WsMission): ProMissionStatus {
  switch (m.status) {
    case "NOUVELLE":
      return "DISPONIBLE";
    case "EN_COURS":
      return m.step || "TRAVAUX_EN_COURS";
    default:
      return m.status;
  }
}

function toMissionDTO(db: MockDbData, m: WsMission, viewerId: string | null, admin: boolean): ProMissionDTO {
  const assignedToViewer = !!viewerId && m.proUserId === viewerId;
  const accepted = m.status !== "NOUVELLE";
  const assignedProvider = m.proId ? providersOf(db).find((p) => p.id === m.proId) : undefined;
  return {
    id: m.id,
    title: m.title,
    description: m.description,
    clientName: m.clientName,
    clientPhone: admin || (assignedToViewer && accepted) ? m.clientPhone : "",
    location: m.address && m.region && m.address.toLowerCase().includes(m.region.toLowerCase()) ? m.address : [m.address, m.region].filter(Boolean).join(", "),
    region: m.region,
    pole: m.category,
    rewardFCFA: m.budgetFCFA,
    scheduledDate: m.scheduledAt,
    status: missionStatus(m),
    isDirect: m.status === "NOUVELLE" && !!m.proUserId,
    assignedPro: accepted ? assignedProvider?.fullName || "" : undefined,
    acceptedAt: m.acceptedAt,
    completedAt: m.completedAt,
    technicianReport: assignedToViewer || admin ? m.technicianReport : undefined,
    completionPhoto: assignedToViewer || admin ? m.completionPhoto : undefined,
    createdAt: m.createdAt,
  };
}

/** Missions visibles : ouvertes de sa spécialité + les siennes (admin : toutes). */
function visibleMissions(db: MockDbData, user: MockUser, admin: boolean): WsMission[] {
  const missions = missionsOf(db);
  if (admin && user.role === "ADMIN") return missions;
  const category = providerOfUser(db, user.id)?.category;
  return missions.filter((m) => m.proUserId === user.id || (!m.proUserId && !m.proId && m.status === "NOUVELLE" && !!category && m.category === category));
}

/* ---------------- Gains ---------------- */

function earningsOf(db: MockDbData, userId: string): ProEarningsDTO {
  const totalEarnedFCFA = missionsOf(db)
    .filter((m) => m.proUserId === userId && m.status === "TERMINEE")
    .reduce((s, m) => s + (Number(m.budgetFCFA) || 0), 0);
  const mine = payoutsOf(db).filter((p) => p.proUserId === userId && p.status !== "REJETE");
  const paidOutFCFA = mine.reduce((s, p) => s + (Number(p.amountFCFA) || 0), 0);
  const pendingPayoutFCFA = mine.filter((p) => p.status === "EN_ATTENTE").reduce((s, p) => s + (Number(p.amountFCFA) || 0), 0);
  return { totalEarnedFCFA, paidOutFCFA, pendingPayoutFCFA, availableBalanceFCFA: Math.max(0, totalEarnedFCFA - paidOutFCFA) };
}

const toPayoutDTO = (p: WsPayout): ProPayoutDTO => ({
  id: p.id,
  transactionRef: p.id,
  amountFCFA: p.amountFCFA,
  paymentMethod: p.method,
  phone: p.phone,
  status: p.status,
  requestedAt: p.requestedAt,
  processedAt: p.processedAt,
});

/* ---------------- Fiche prestataire ---------------- */

function toProfileDTO(db: MockDbData, user: MockUser): ProProfileDTO {
  const p = providerOfUser(db, user.id);
  const row = db.profiles.find((r) => r.user_id === user.id && r.profile_type === "PROFESSIONAL");
  const profileStatus = proIsActive(user) ? "ACTIVE" : "PENDING";
  if (p) {
    const { name: _n, location: _l, userId: _u, coverageAreas, isOnline, updatedAt: _up, ...dto } = p;
    return { ...dto, userId: user.id, coverageAreas: coverageAreas || [], isOnline: isOnline ?? p.available, profileStatus, exists: true };
  }
  return {
    id: "",
    userId: user.id,
    fullName: row?.display_name || user.fullName,
    category: "Électricité",
    region: row?.region || user.region,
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
    coverageAreas: [],
    isOnline: true,
    profileStatus,
    exists: false,
  };
}

/** Applique les champs autorisés (jamais note / avis / certification / missions terminées). */
function applyProfile(p: WsProvider, data: ProProfileUpdateInput): void {
  if (data.fullName !== undefined) p.fullName = p.name = data.fullName;
  if (data.category !== undefined) p.category = data.category;
  if (data.region !== undefined) p.region = p.location = data.region;
  if (data.phone !== undefined) p.phone = data.phone;
  if (data.avatar !== undefined) p.avatar = data.avatar;
  if (data.hourlyRateFCFA !== undefined) p.hourlyRateFCFA = data.hourlyRateFCFA;
  if (data.skills !== undefined) p.skills = data.skills;
  if (data.bio !== undefined) p.bio = data.bio;
  if (data.coverageAreas !== undefined) p.coverageAreas = Array.from(new Set(data.coverageAreas));
  const online = data.isOnline ?? data.available;
  if (online !== undefined) p.available = p.isOnline = online;
  p.updatedAt = new Date().toISOString();
}

/** Création ou mise à jour de la fiche du compte `user` (POST /api/pro/profile et /api/db/providers/sync). */
function upsertProfile(db: MockDbData, user: MockUser, body: unknown): MockResponse {
  const existing = providerOfUser(db, user.id);
  if (existing) {
    const parsed = parseBody(proProfileUpdateSchema, body);
    if ("res" in parsed) return parsed.res;
    applyProfile(existing, parsed.data);
    audit(user.id, "PRO_PROFILE_UPDATE", existing.id);
    commit();
    return ok({ profile: toProfileDTO(db, user) });
  }
  const parsed = parseBody(proProfileSchema, body);
  if ("res" in parsed) return parsed.res;
  const d = parsed.data;
  const created: WsProvider = {
    id: newId("PRO"),
    userId: user.id,
    fullName: d.fullName,
    name: d.fullName,
    category: d.category,
    region: d.region,
    location: d.region,
    phone: d.phone,
    avatar: d.avatar || "",
    rating: 0,
    reviewsCount: 0,
    hourlyRateFCFA: d.hourlyRateFCFA,
    verified: false,
    skills: d.skills,
    bio: d.bio || "",
    completedJobs: 0,
    available: d.isOnline ?? d.available ?? true,
    isOnline: d.isOnline ?? d.available ?? true,
    coverageAreas: Array.from(new Set(d.coverageAreas)),
    updatedAt: new Date().toISOString(),
  };
  providersOf(db).push(created);
  audit(user.id, "PRO_PROFILE_CREATE", created.id);
  commit();
  return ok({ profile: toProfileDTO(db, user) }, 201);
}

/* ---------------- Portfolio ---------------- */

function toPortfolioDTO(db: MockDbData, p: WsPortfolio): PortfolioItemDTO {
  const owner = db.users.find((u) => u.id === p.proUserId);
  return {
    id: p.id,
    proUserId: p.proUserId,
    proName: providerOfUser(db, p.proUserId)?.fullName || owner?.fullName || "",
    title: p.title,
    description: p.description,
    specialty: p.specialty || p.category,
    category: p.category,
    location: p.location || "",
    estimatedCostFCFA: p.estimatedCostFCFA,
    executionTime: p.executionTime,
    guaranteePeriod: p.guaranteePeriod,
    mainMediaUrl: p.mainMediaUrl,
    mainMediaType: p.mainMediaType,
    galleryImages: p.galleryImages || [],
    isActive: p.isActive !== false,
    completedAt: p.completedAt,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/** Réalisation existante et appartenant au prestataire connecté (admin : toute réalisation). */
function ownPortfolioItem(ctx: MockContext): { item: WsPortfolio } | { res: MockResponse } {
  const item = portfolioOf(ctx.db).find((p) => p.id === ctx.params.id);
  if (!item) return { res: fail(404, "Réalisation introuvable.") };
  if (!isAdmin(ctx) && item.proUserId !== ctx.user!.id) return { res: fail(403, "Cette réalisation appartient à un autre prestataire.") };
  return { item };
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

/** Toute route du domaine s'assure d'abord que les données de démo du domaine sont présentes. */
const withSeed =
  (handler: (ctx: MockContext) => MockResponse | Promise<MockResponse>) =>
  (ctx: MockContext): MockResponse | Promise<MockResponse> => {
    ensureWorkspaceSeed(ctx.db);
    return handler(ctx);
  };

const PRO: MockRoute["auth"] = ["PROFESSIONAL"];

const clientRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/client/quotes",
    auth: "user",
    handler: withSeed((ctx) => ok({ quotes: ctx.db.quotes.filter((q) => q.userId === ctx.user!.id).sort(byDateDesc) })),
  },
  {
    method: "GET",
    path: "/api/client/orders",
    auth: "user",
    handler: withSeed((ctx) =>
      ok({
        orders: ctx.db.orders
          .filter((o) => o.userId === ctx.user!.id)
          .map(({ vendorIds: _v, ...o }) => o)
          .sort(byDateDesc),
      })
    ),
  },
  {
    method: "GET",
    path: "/api/client/bookings",
    auth: "user",
    handler: withSeed((ctx) => ok({ bookings: ctx.db.bookings.filter((b) => b.clientId === ctx.user!.id).sort(byDateDesc) })),
  },
  {
    method: "GET",
    path: "/api/client/courses",
    auth: "user",
    handler: withSeed((ctx) => {
      const courses: ClientCourseDTO[] = [];
      for (const e of ctx.db.enrollments.filter((x) => x.userId === ctx.user!.id).sort(byDateDesc)) {
        const c = ctx.db.courses.find((x) => x.id === e.courseId);
        if (!c) continue;
        const { ownerId: _o, status: _s, instructor: _i, duration: _d, studentsCount: _c, ...course } = c;
        courses.push({ ...course, enrollmentId: e.id, progressPercent: e.progressPercent, certificateId: e.certificateId, enrolledAt: e.createdAt });
      }
      return ok({ courses });
    }),
  },
  {
    method: "GET",
    path: "/api/client/tickets",
    auth: "user",
    handler: withSeed((ctx) => ok({ tickets: ctx.db.tickets.filter((t) => t.userId === ctx.user!.id).sort(byDateDesc) })),
  },
  {
    method: "GET",
    path: "/api/client/stats",
    auth: "user",
    handler: withSeed((ctx) => {
      const me = ctx.user!.id;
      const quotes = ctx.db.quotes.filter((q) => q.userId === me);
      const orders = ctx.db.orders.filter((o) => o.userId === me);
      const bookings = ctx.db.bookings.filter((b) => b.clientId === me);
      const enrollments = ctx.db.enrollments.filter((e) => e.userId === me && ctx.db.courses.some((c) => c.id === e.courseId));
      const stats: ClientStatsDTO = {
        quotes: quotes.length,
        quotesAwaitingDecision: quotes.filter((q) => q.status === "PROPOSITION_ENVOYEE").length,
        orders: orders.length,
        ordersInProgress: orders.filter((o) => o.status !== "LIVREE" && o.status !== "ANNULEE").length,
        totalPaidFCFA: orders.filter((o) => o.paymentStatus === "SUCCES").reduce((s, o) => s + (Number(o.totalFCFA) || 0), 0),
        bookings: bookings.length,
        upcomingBookings: bookings.filter((b) => b.status === "CONFIRMEE" || b.status === "EN_COURS").length,
        courses: enrollments.length,
        certificates: enrollments.filter((e) => !!e.certificateId).length,
        openTickets: ctx.db.tickets.filter((t) => t.userId === me && t.status !== "RESOLU").length,
      };
      return ok({ stats });
    }),
  },
];

const proRoutes: MockRoute[] = [
  /* ---------- Fiche ---------- */
  {
    method: "GET",
    path: "/api/pro/profile",
    auth: PRO,
    handler: withSeed((ctx) => ok({ profile: toProfileDTO(ctx.db, ctx.user!) })),
  },
  {
    method: "POST",
    path: "/api/pro/profile",
    auth: PRO,
    handler: withSeed((ctx) => guardActivePro(ctx) ?? upsertProfile(ctx.db, ctx.user!, ctx.body)),
  },
  {
    method: "PUT",
    path: "/api/pro/profile",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const existing = providerOfUser(ctx.db, ctx.user!.id);
      if (!existing) return fail(404, "Aucune fiche prestataire enregistrée : complétez d'abord votre fiche.");
      const parsed = parseBody(proProfileUpdateSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      applyProfile(existing, parsed.data);
      audit(ctx.user!.id, "PRO_PROFILE_UPDATE", existing.id);
      commit();
      return ok({ profile: toProfileDTO(ctx.db, ctx.user!) });
    }),
  },
  {
    method: "POST",
    path: "/api/db/providers/sync",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const provider = ctx.body?.provider;
      if (!provider || typeof provider !== "object") return fail(400, "Fiche prestataire manquante (`provider`).");
      const targetId = typeof provider.id === "string" ? provider.id : "";
      if (isAdmin(ctx) && targetId) {
        const target = providersOf(ctx.db).find((p) => p.id === targetId);
        if (!target) return fail(404, "Fiche prestataire introuvable.");
        const parsed = parseBody(proProfileUpdateSchema, provider);
        if ("res" in parsed) return parsed.res;
        applyProfile(target, parsed.data);
        audit(ctx.user!.id, "PRO_PROFILE_SYNC_ADMIN", target.id);
        commit();
        const owner = target.userId ? ctx.db.users.find((u) => u.id === target.userId) : undefined;
        return ok({ provider: owner ? toProfileDTO(ctx.db, owner) : target });
      }
      const own = providerOfUser(ctx.db, ctx.user!.id);
      if (targetId && targetId !== own?.id && targetId !== ctx.user!.id) return fail(403, "Vous ne pouvez synchroniser que votre propre fiche.");
      const res = upsertProfile(ctx.db, ctx.user!, provider);
      return res.body?.success ? { status: res.status, body: { success: true, provider: res.body.profile } } : res;
    }),
  },

  /* ---------- Missions ---------- */
  {
    method: "GET",
    path: "/api/pro/missions",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const admin = isAdmin(ctx);
      const missions = visibleMissions(ctx.db, ctx.user!, admin)
        .map((m) => toMissionDTO(ctx.db, m, ctx.user!.id, admin))
        .sort(byDateDesc);
      return ok({ missions });
    }),
  },
  {
    method: "POST",
    path: "/api/pro/missions/:id/accept",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const m = missionsOf(ctx.db).find((x) => x.id === ctx.params.id);
      if (!m) return fail(404, "Mission introuvable.");
      const me = ctx.user!;
      const provider = providerOfUser(ctx.db, me.id);
      if (!provider) return fail(403, "Complétez d'abord votre fiche prestataire pour accepter des missions.");
      if (m.status !== "NOUVELLE") {
        return fail(409, m.proUserId === me.id ? "Vous avez déjà accepté cette mission." : "Cette mission n'est plus disponible (déjà attribuée ou close).");
      }
      if (m.proUserId && m.proUserId !== me.id) return fail(403, "Cette demande est adressée à un autre prestataire.");
      if (!m.proUserId && m.category !== provider.category) return fail(403, `Mission hors de votre spécialité (${m.category}).`);
      m.proId = provider.id;
      m.proUserId = me.id;
      m.status = "ACCEPTEE";
      m.step = undefined;
      m.acceptedAt = new Date().toISOString();
      audit(me.id, "PRO_MISSION_ACCEPT", m.id);
      commit();
      return ok({ mission: toMissionDTO(ctx.db, m, me.id, false) });
    }),
  },
  {
    method: "PUT",
    path: "/api/pro/missions/:id/status",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const m = missionsOf(ctx.db).find((x) => x.id === ctx.params.id);
      if (!m) return fail(404, "Mission introuvable.");
      const me = ctx.user!;
      if (m.proUserId !== me.id && !isAdmin(ctx)) return fail(403, "Seul le prestataire assigné peut faire avancer cette mission.");
      const parsed = parseBody(proMissionStatusSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const { status: next, technicianReport, completionPhoto } = parsed.data;
      const current = missionStatus(m);
      const ORDER: ProMissionStatus[] = ["ACCEPTEE", "EN_ROUTE", "SUR_SITE", "TRAVAUX_EN_COURS", "TERMINEE"];
      const from = ORDER.indexOf(current);
      if (current === "DISPONIBLE") return fail(409, "Acceptez d'abord cette mission avant de déclarer son avancement.");
      if (from < 0 || current === "TERMINEE") return fail(409, "Cette mission est close : son statut ne peut plus changer.");
      if (ORDER.indexOf(next) !== from + 1) {
        return fail(409, `Étape refusée : la mission est « ${current} », l'étape suivante attendue est « ${ORDER[from + 1]} ».`);
      }
      if (next === "TERMINEE") {
        m.status = "TERMINEE";
        m.step = undefined;
        m.completedAt = new Date().toISOString();
        if (technicianReport) m.technicianReport = technicianReport;
        if (completionPhoto) m.completionPhoto = completionPhoto;
        const provider = m.proId ? providersOf(ctx.db).find((p) => p.id === m.proId) : undefined;
        if (provider) provider.completedJobs = (Number(provider.completedJobs) || 0) + 1;
      } else {
        m.status = "EN_COURS";
        m.step = next;
      }
      audit(me.id, "PRO_MISSION_STATUS", m.id, next);
      commit();
      return ok({ mission: toMissionDTO(ctx.db, m, m.proUserId, isAdmin(ctx)) });
    }),
  },

  /* ---------- Chiffres, gains, retraits, réservations ---------- */
  {
    method: "GET",
    path: "/api/pro/stats",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const me = ctx.user!;
      const provider = providerOfUser(ctx.db, me.id);
      const mine = missionsOf(ctx.db).filter((m) => m.proUserId === me.id);
      const visible = visibleMissions(ctx.db, me, false);
      const earnings = earningsOf(ctx.db, me.id);
      const stats: ProStatsDTO = {
        isOnline: provider ? provider.isOnline ?? provider.available : false,
        availableMissions: visible.filter((m) => m.status === "NOUVELLE").length,
        activeMissions: mine.filter((m) => m.status === "ACCEPTEE" || m.status === "EN_COURS").length,
        completedMissions: mine.filter((m) => m.status === "TERMINEE").length,
        totalEarnedFCFA: earnings.totalEarnedFCFA,
        availableBalanceFCFA: earnings.availableBalanceFCFA,
        rating: Number(provider?.rating) || 0,
        reviewsCount: Number(provider?.reviewsCount) || 0,
        verified: !!provider?.verified,
        portfolioCount: portfolioOf(ctx.db).filter((p) => p.proUserId === me.id).length,
      };
      return ok({ stats });
    }),
  },
  {
    method: "GET",
    path: "/api/pro/earnings",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const me = ctx.user!.id;
      const payoutHistory = payoutsOf(ctx.db)
        .filter((p) => p.proUserId === me)
        .sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
        .map(toPayoutDTO);
      return ok({ earnings: earningsOf(ctx.db, me), payoutHistory });
    }),
  },
  {
    method: "POST",
    path: "/api/pro/payouts/request",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const parsed = parseBody(proPayoutSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const me = ctx.user!.id;
      const { amountFCFA, paymentMethod, phone } = parsed.data;
      const balance = earningsOf(ctx.db, me).availableBalanceFCFA;
      if (amountFCFA > balance) {
        const msg = `Montant supérieur à votre solde disponible (${balance.toLocaleString("fr-FR")} FCFA).`;
        return fail(400, msg, { fieldErrors: { amountFCFA: msg }, availableBalanceFCFA: balance });
      }
      const payout: WsPayout = { id: newId("PRET"), proUserId: me, amountFCFA, method: paymentMethod, phone, status: "EN_ATTENTE", requestedAt: new Date().toISOString() };
      payoutsOf(ctx.db).unshift(payout);
      audit(me, "PRO_PAYOUT_REQUEST", payout.id, `${amountFCFA} FCFA`);
      commit();
      return ok({ payout: toPayoutDTO(payout), earnings: earningsOf(ctx.db, me) }, 201);
    }),
  },
  {
    method: "GET",
    path: "/api/pro/bookings",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const provider = providerOfUser(ctx.db, ctx.user!.id);
      const bookings: BookingDTO[] = provider ? ctx.db.bookings.filter((b) => b.proId === provider.id).sort(byDateDesc) : [];
      return ok({ bookings });
    }),
  },

  {
    method: "PUT",
    path: "/api/pro/bookings/:id/status",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const booking = ctx.db.bookings.find((b) => b.id === ctx.params.id) as (BookingDTO & { status: string; updatedAt?: string }) | undefined;
      if (!booking) return fail(404, "Réservation introuvable.");
      const provider = providerOfUser(ctx.db, ctx.user!.id);
      if (!isAdmin(ctx) && (!provider || booking.proId !== provider.id)) return fail(403, "Cette réservation est adressée à un autre prestataire.");
      const parsed = parseBody(proBookingStatusSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const next = parsed.data.status;
      const ALLOWED: Record<string, string[]> = { EN_ATTENTE: ["CONFIRMEE", "ANNULEE"], CONFIRMEE: ["EN_COURS", "ANNULEE"], EN_COURS: ["TERMINEE"] };
      if (!(ALLOWED[booking.status] || []).includes(next)) {
        return fail(409, `Changement refusé : la réservation est « ${booking.status} » et ne peut pas passer à « ${next} ».`);
      }
      booking.status = next;
      booking.updatedAt = new Date().toISOString();
      audit(ctx.user!.id, "PRO_BOOKING_STATUS", booking.id, next);
      commit();
      return ok({ booking });
    }),
  },

  /* ---------- Portfolio ---------- */
  {
    method: "GET",
    path: "/api/pro/portfolio",
    auth: "user",
    handler: withSeed((ctx) => {
      const me = ctx.user!;
      const requested = (ctx.query.get("proId") || "").trim();
      const targetUserId = !requested || requested === me.id ? me.id : providersOf(ctx.db).find((p) => p.id === requested)?.userId || requested;
      if (targetUserId === me.id) {
        if (ctx.session?.role !== "PROFESSIONAL" && !isAdmin(ctx)) return fail(403, "Accès réservé aux prestataires.");
        const denied = guardActivePro(ctx);
        if (denied) return denied;
        const portfolio = portfolioOf(ctx.db).filter((p) => p.proUserId === me.id).sort(byDateDesc).map((p) => toPortfolioDTO(ctx.db, p));
        return ok({ portfolio });
      }
      if (!ctx.db.users.some((u) => u.id === targetUserId)) return fail(404, "Prestataire introuvable.");
      const portfolio = portfolioOf(ctx.db)
        .filter((p) => p.proUserId === targetUserId && (isAdmin(ctx) || p.isActive !== false))
        .sort(byDateDesc)
        .map((p) => toPortfolioDTO(ctx.db, p));
      return ok({ portfolio });
    }),
  },
  {
    method: "POST",
    path: "/api/pro/portfolio",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const parsed = parseBody(portfolioSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const me = ctx.user!;
      if (portfolioOf(ctx.db).filter((p) => p.proUserId === me.id).length >= WORKSPACE_LIMITS.maxPortfolioItems) {
        return fail(409, `Limite de ${WORKSPACE_LIMITS.maxPortfolioItems} réalisations atteinte : supprimez-en une avant d'en publier une nouvelle.`);
      }
      const d = parsed.data;
      const now = new Date().toISOString();
      const item: WsPortfolio = {
        id: newId("PF"),
        proUserId: me.id,
        title: d.title,
        description: d.description || "",
        category: providerOfUser(ctx.db, me.id)?.category || d.specialty || "",
        specialty: d.specialty || undefined,
        location: d.location,
        estimatedCostFCFA: d.estimatedCostFCFA,
        executionTime: d.executionTime || undefined,
        guaranteePeriod: d.guaranteePeriod || undefined,
        mainMediaUrl: d.mainMediaUrl,
        mainMediaType: d.mainMediaType,
        galleryImages: d.galleryImages,
        isActive: d.isActive ?? true,
        completedAt: now,
        createdAt: now,
      };
      portfolioOf(ctx.db).unshift(item);
      audit(me.id, "PRO_PORTFOLIO_CREATE", item.id);
      commit();
      return ok({ portfolio: toPortfolioDTO(ctx.db, item) }, 201);
    }),
  },
  {
    method: "PUT",
    path: "/api/pro/portfolio/:id",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const found = ownPortfolioItem(ctx);
      if ("res" in found) return found.res;
      const parsed = parseBody(portfolioUpdateSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const { item } = found;
      const d = parsed.data;
      if (d.title !== undefined) item.title = d.title;
      if (d.description !== undefined) item.description = d.description;
      if (d.specialty !== undefined) item.specialty = d.specialty || undefined;
      if (d.location !== undefined) item.location = d.location;
      if ("estimatedCostFCFA" in d) item.estimatedCostFCFA = d.estimatedCostFCFA;
      if (d.executionTime !== undefined) item.executionTime = d.executionTime || undefined;
      if (d.guaranteePeriod !== undefined) item.guaranteePeriod = d.guaranteePeriod || undefined;
      if (d.mainMediaUrl !== undefined) item.mainMediaUrl = d.mainMediaUrl;
      if (d.mainMediaType !== undefined) item.mainMediaType = d.mainMediaType;
      if (d.galleryImages !== undefined) item.galleryImages = d.galleryImages;
      if (d.isActive !== undefined) item.isActive = d.isActive;
      item.updatedAt = new Date().toISOString();
      audit(ctx.user!.id, "PRO_PORTFOLIO_UPDATE", item.id);
      commit();
      return ok({ portfolio: toPortfolioDTO(ctx.db, item) });
    }),
  },
  {
    method: "DELETE",
    path: "/api/pro/portfolio/:id",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const found = ownPortfolioItem(ctx);
      if ("res" in found) return found.res;
      ctx.db.portfolio = ctx.db.portfolio.filter((p) => p.id !== found.item.id);
      audit(ctx.user!.id, "PRO_PORTFOLIO_DELETE", found.item.id);
      commit();
      return ok({ deletedId: found.item.id });
    }),
  },
];

export const workspaceRoutes: MockRoute[] = [...clientRoutes, ...proRoutes];
