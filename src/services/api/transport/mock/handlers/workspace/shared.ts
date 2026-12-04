/** Faux serveur (workspace) : données et outils communs aux routes du domaine. */
import type { z } from "zod";
import { validate } from "@/shared/validation";
import { clientPhoneVisible, proEarnings } from "@/domains/prestations";
import {
  proProfileSchema,
  proProfileUpdateSchema,
  type PortfolioItemDTO,
  type ProEarningsDTO,
  type ProMissionStatus,
  type ProPayoutDTO,
  type ProProfileDTO,
  type ProProfileUpdateInput,
} from "../../../../contract/domains/workspace";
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
} from "../../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../../router";
import { missionAdminFields } from "./mission-extras";
import type { MissionDTO } from "../../../../contract/domains/prestations-v1";

/* ------------------------------------------------------------------ */
/* Formes stockées étendues (champs facultatifs propres au domaine)    */
/* ------------------------------------------------------------------ */

// Champs propres au domaine : déclarés dans db.ts (MockMission, MockProvider, MockPortfolioItem, MockProPayout).
export type MissionStep = NonNullable<MockMission["step"]>;
export type WsMission = MockMission;
export type WsProvider = MockProvider;
export type WsPortfolio = MockPortfolioItem;
export type WsPayout = MockProPayout;
export type WsDb = MockDbData & { __workspaceSeed?: number };

export const missionsOf = (db: MockDbData) => db.missions as WsMission[];
export const providersOf = (db: MockDbData) => db.providers as WsProvider[];
export const portfolioOf = (db: MockDbData) => db.portfolio as WsPortfolio[];
export const payoutsOf = (db: MockDbData) => db.proPayouts as WsPayout[];

/* ------------------------------------------------------------------ */
/* Données de démo complémentaires (idempotent)                        */
/* ------------------------------------------------------------------ */

export const WORKSPACE_SEED_VERSION = 2;
export const DAY = 24 * 3600 * 1000;
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();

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
    if (m.status !== "NOUVELLE" && m.proUserId && !m.acceptedAt)
      m.acceptedAt = new Date(Date.parse(m.createdAt) + 6 * 3600 * 1000).toISOString();
    if (m.status === "EN_COURS" && !m.step) m.step = "TRAVAUX_EN_COURS";
  }

  // Historique de missions terminées du prestataire TEST : gains cohérents avec ses retraits (150 000 payés + 40 000 en attente).
  if (pro && !missions.some((m) => m.id === "MIS-D-101")) {
    const base = {
      proId: "PRO-MD-001",
      proUserId: pro.id,
      category: "Électricité",
      region: "Dakar",
      status: "TERMINEE" as const,
    };
    missions.push(
      {
        ...base,
        id: "MIS-D-101",
        clientId: "ext-client-11",
        clientName: "Résidence Les Filaos",
        clientPhone: "+221 77 612 40 18",
        title: "Installation d'un inverseur de source pour groupe électrogène",
        description: "Inverseur automatique 63 A et raccordement du groupe de 20 kVA.",
        address: "Ouakam, Dakar",
        budgetFCFA: 120000,
        scheduledAt: daysAgo(50),
        createdAt: daysAgo(56),
        acceptedAt: daysAgo(55),
        completedAt: daysAgo(50),
        technicianReport: "Inverseur posé et testé, basculement en 8 s.",
      },
      {
        ...base,
        id: "MIS-D-102",
        clientId: "ext-client-12",
        clientName: "Immeuble Ndiaye Frères",
        clientPhone: "+221 76 330 98 12",
        title: "Mise à la terre d'un immeuble R+3",
        description: "Piquets de terre, barrette de coupure et mesure de la résistance.",
        address: "Grand Yoff, Dakar",
        budgetFCFA: 95000,
        scheduledAt: daysAgo(75),
        createdAt: daysAgo(80),
        acceptedAt: daysAgo(79),
        completedAt: daysAgo(75),
        technicianReport: "Résistance mesurée : 12 Ω. Rapport remis au syndic.",
      },
      {
        ...base,
        id: "MIS-D-103",
        clientId: "ext-client-13",
        clientName: "Restaurant Le Djoloff",
        clientPhone: "+221 33 824 61 70",
        title: "Dépannage du tableau de la cuisine",
        description: "Disjoncteur différentiel qui déclenche en service.",
        address: "Fann Hock, Dakar",
        budgetFCFA: 35000,
        scheduledAt: daysAgo(15),
        createdAt: daysAgo(16),
        acceptedAt: daysAgo(16),
        completedAt: daysAgo(15),
        technicianReport: "Four défectueux isolé, différentiel remplacé.",
      },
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

export const byDateDesc = <T extends { createdAt?: string }>(a: T, b: T) =>
  (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0);

/** 400 avec une erreur par champ (même format que les formulaires). */
export function parseBody<S extends z.ZodTypeAny>(
  schema: S,
  body: unknown,
): { ok: true; data: z.output<S> } | { ok: false; res: MockResponse } {
  const res = validate(schema, body);
  if (res.ok) return { ok: true, data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { ok: false, res: fail(400, first, { fieldErrors: res.errors }) };
}

export const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

/** Profil Prestataire validé (même règle que le bandeau « en attente » de l'espace). */
export function proIsActive(user: MockUser): boolean {
  if (user.status === "SUSPENDED") return false;
  if (user.proStatus === "ESSAI_GRATUIT") return !!user.trialExpiresAt && Date.parse(user.trialExpiresAt) > Date.now();
  return user.proApproved === true || user.proStatus === "ACTIF_ABONNE" || user.proStatus === "ACTIVE";
}

export const PENDING_MESSAGE =
  "Votre profil Prestataire est en attente de validation par l'équipe SEN AURA TECH : cette fonction sera disponible dès son activation.";

/** Garde des routes /api/pro/* (hors lecture de la fiche). Renvoie une réponse d'erreur ou null. */
export function guardActivePro(ctx: MockContext): MockResponse | null {
  if (isAdmin(ctx)) return null;
  if (!ctx.user || !proIsActive(ctx.user)) return fail(403, PENDING_MESSAGE, { code: "PRO_PENDING" });
  return null;
}

export const providerOfUser = (db: MockDbData, userId: string) => providersOf(db).find((p) => p.userId === userId);

/* ---------------- Missions ---------------- */

export function missionStatus(m: WsMission): ProMissionStatus {
  switch (m.status) {
    case "NOUVELLE":
      return "DISPONIBLE";
    case "EN_COURS":
      return m.step || "TRAVAUX_EN_COURS";
    default:
      return m.status;
  }
}

export function toMissionDTO(db: MockDbData, m: WsMission, viewerId: string | null, admin: boolean): MissionDTO {
  const assignedToViewer = !!viewerId && m.proUserId === viewerId;
  const accepted = m.status !== "NOUVELLE";
  const assignedProvider = m.proId ? providersOf(db).find((p) => p.id === m.proId) : undefined;
  return {
    id: m.id,
    title: m.title,
    description: m.description,
    clientName: m.clientName,
    clientPhone: clientPhoneVisible({ admin, assignedToViewer, accepted }) ? m.clientPhone : "",
    location:
      m.address && m.region && m.address.toLowerCase().includes(m.region.toLowerCase())
        ? m.address
        : [m.address, m.region].filter(Boolean).join(", "),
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
    ...missionAdminFields(db, m, admin),
    createdAt: m.createdAt,
  };
}

/** Missions visibles : ouvertes de sa spécialité + les siennes (admin : toutes). */
export function visibleMissions(db: MockDbData, user: MockUser, admin: boolean): WsMission[] {
  const missions = missionsOf(db);
  if (admin && user.role === "ADMIN") return missions;
  const category = providerOfUser(db, user.id)?.category;
  return missions.filter(
    (m) =>
      m.proUserId === user.id ||
      (!m.proUserId && !m.proId && m.status === "NOUVELLE" && !!category && m.category === category),
  );
}

/* ---------------- Gains ---------------- */

export function earningsOf(db: MockDbData, userId: string): ProEarningsDTO {
  // Règle du domaine Prestations : gains = missions terminées ; solde = gagné − versé − retraits en attente.
  const rewards = missionsOf(db)
    .filter((m) => m.proUserId === userId && m.status === "TERMINEE")
    .map((m) => Number(m.budgetFCFA) || 0);
  return proEarnings(
    rewards,
    payoutsOf(db).filter((p) => p.proUserId === userId),
  );
}

export const toPayoutDTO = (p: WsPayout): ProPayoutDTO => ({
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

export function toProfileDTO(db: MockDbData, user: MockUser): ProProfileDTO {
  const p = providerOfUser(db, user.id);
  const row = db.profiles.find((r) => r.user_id === user.id && r.profile_type === "PROFESSIONAL");
  const profileStatus = proIsActive(user) ? "ACTIVE" : "PENDING";
  if (p) {
    const { name: _n, location: _l, userId: _u, coverageAreas, isOnline, updatedAt: _up, ...dto } = p;
    return {
      ...dto,
      userId: user.id,
      coverageAreas: coverageAreas || [],
      isOnline: isOnline ?? p.available,
      profileStatus,
      exists: true,
    };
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
export function applyProfile(p: WsProvider, data: ProProfileUpdateInput): void {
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
export function upsertProfile(db: MockDbData, user: MockUser, body: unknown): MockResponse {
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

export function toPortfolioDTO(db: MockDbData, p: WsPortfolio): PortfolioItemDTO {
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
export function ownPortfolioItem(ctx: MockContext): { item: WsPortfolio } | { res: MockResponse } {
  const item = portfolioOf(ctx.db).find((p) => p.id === ctx.params.id);
  if (!item) return { res: fail(404, "Réalisation introuvable.") };
  if (!isAdmin(ctx) && item.proUserId !== ctx.user!.id)
    return { res: fail(403, "Cette réalisation appartient à un autre prestataire.") };
  return { item };
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

/** Toute route du domaine s'assure d'abord que les données de démo du domaine sont présentes. */
export const withSeed =
  (handler: (ctx: MockContext) => MockResponse | Promise<MockResponse>) =>
  (ctx: MockContext): MockResponse | Promise<MockResponse> => {
    ensureWorkspaceSeed(ctx.db);
    return handler(ctx);
  };

export const PRO: MockRoute["auth"] = ["PROFESSIONAL"];
