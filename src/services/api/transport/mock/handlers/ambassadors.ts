/**
 * Faux serveur — domaine e. Ambassadeurs.
 * Fichier propre à ce domaine (aucun autre agent ne le modifie). Déjà enregistré dans mock/index.ts.
 * Données de démo supplémentaires : ajoutées par `ensureAmbassadorsSeed` (idempotente, appelée à l'import et
 * avant chaque requête du domaine), sans modifier seed.ts.
 *
 * Règles (identiques au contrat contract/domains/ambassadors.ts) :
 * - périmètre ambassadeur = candidature VALIDE rattachée au compte de la session (sinon 403) ; l'admin voit tout ;
 * - chaque corps est revalidé avec LE MÊME schéma zod que le formulaire (400 + fieldErrors) ;
 * - « Projet signé » / « Payé » réservés à l'admin ; retrait plafonné au solde disponible ;
 * - vérification publique d'un matricule : jamais de téléphone ni d'email.
 */
import type { AmbassadorCommissionDTO, AmbassadorPayoutDTO, AmbassadorProspectDTO } from "../../../contract/types";
import type {
  AmbassadorCommissionSummaryDTO,
  AmbassadorLeaderboardRowDTO,
  AmbassadorMeDTO,
  AmbassadorPublicCardDTO,
  AmbassadorStatsDTO,
} from "../../../contract/domains/ambassadors";
import {
  ADMIN_ONLY_PROSPECT_STATUSES,
  adminProspectCreateSchema,
  ambassadorApplySchema,
  applicationDecisionSchema,
  matriculeSchema,
  payoutProcessSchema,
  payoutRequestSchema,
  prospectCreateSchema,
  prospectStatusSchema,
  prospectUpdateSchema,
} from "../../../contract/domains/ambassadors.schemas";
import { validate } from "@/shared/validation";
import {
  EARNED_COMMISSION_STATUSES,
  ambassadorBalance,
  checkAmbassadorPayout,
  checkProspectStatusChange,
  commissionAmount,
  commissionStatusAfter,
  defaultCommissionRate,
  nextMatricule as nextMatriculeOf,
  type CommissionStatus,
  type ProspectStatus,
} from "@/domains/ambassadeurs";
import { audit, cleanPhone, commit, db, newId, type MockDbData } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";
import { minWithdrawal, REGISTRATIONS_CLOSED, registrationsOpen } from "./shared";

type Application = MockDbData["ambassadorApplications"][number] & { validatedAt?: string; suspendedAt?: string };

/* ------------------------------------------------------------------ */
/* Données de démonstration complémentaires (idempotent)               */
/* ------------------------------------------------------------------ */

const SEED_MARK = "__ambassadorsSeedV1";
const SEED_FIX_V2 = "__ambassadorsSeedFixV2";
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

/**
 * Ajoute un 2e ambassadeur validé (sans compte de connexion) et un ambassadeur suspendu, avec prospects,
 * commission et retrait versé, pour le classement, la liste admin (QR codes) et la vérification « inactif ».
 * Marqueur persistant : une suppression faite pendant la démo n'est pas « réparée » au rechargement.
 */
export function ensureAmbassadorsSeed(data: MockDbData): void {
  const marked = data as MockDbData & Record<string, unknown>;
  // V2 : le prospect de démo « Boulangerie Ndar » (SAT-P-0001) a une commission COM-0002 : il est donc signé.
  // Sans cela l'ambassadeur pouvait changer son étape (et « Perdu » annulait la commission).
  if (!marked[SEED_FIX_V2]) {
    const ndar = data.prospects.find((x) => x.id === "SAT-P-0001");
    if (ndar && !(ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(ndar.status) && data.commissions.some((c) => c.prospectId === ndar.id && c.status !== "ANNULEE")) {
      ndar.status = "PROJET_SIGNE";
    }
    marked[SEED_FIX_V2] = true;
    commit();
  }
  if (marked[SEED_MARK]) return;
  const apps = data.ambassadorApplications as Application[];
  const hasApp = (id: string) => apps.some((a) => a.id === id);

  const ousmane = apps.find((a) => a.ambassadorCode === "SAT-AMB-0007");
  if (ousmane && !ousmane.validatedAt) ousmane.validatedAt = ousmane.updatedAt || ousmane.createdAt;

  if (!hasApp("SAT-AMB-0021")) {
    apps.push({
      id: "SAT-AMB-0021",
      ambassadorCode: "SAT-AMB-0021",
      fullName: "Mame Diarra Fall",
      email: "mame.diarra.fall@example.sn",
      phone: "+221 77 642 18 90",
      country: "Sénégal",
      city: "Saint-Louis",
      profession: "Consultante commerciale",
      experience: "8 ans dans la vente de solutions bureautiques aux PME du Nord.",
      skills: ["Prospection B2B", "Hôtellerie", "Éducation"],
      contactDomains: ["Entreprises", "Tourisme", "Écoles"],
      motivation: "Accompagner les hôtels et écoles de Saint-Louis dans leur équipement numérique et solaire.",
      commissionRatePercent: 15,
      tier: "GOLD",
      status: "VALIDE",
      createdAt: daysAgo(130),
      updatedAt: daysAgo(126),
      validatedAt: daysAgo(126),
    });
  }
  if (!hasApp("SAT-AMB-0004")) {
    apps.push({
      id: "SAT-AMB-0004",
      ambassadorCode: "SAT-AMB-0004",
      fullName: "Pape Alioune Ndiaye",
      email: "pape.ndiaye@example.sn",
      phone: "+221 78 211 45 09",
      country: "Sénégal",
      city: "Mbour",
      profession: "Technicien réseaux",
      contactDomains: ["Commerces"],
      motivation: "Présenter les solutions de vidéosurveillance aux commerces de la Petite-Côte.",
      commissionRatePercent: 10,
      tier: "BRONZE",
      status: "SUSPENDU",
      feedbackNotes: "Matricule suspendu : utilisation de la carte hors du cadre du programme.",
      createdAt: daysAgo(200),
      updatedAt: daysAgo(15),
      validatedAt: daysAgo(195),
      suspendedAt: daysAgo(15),
    });
  }

  const addProspect = (p: AmbassadorProspectDTO) => {
    if (!data.prospects.some((x) => x.id === p.id)) data.prospects.push(p);
  };
  const mame = { ambassadorId: "SAT-AMB-0021", ambassadorCode: "SAT-AMB-0021", ambassadorName: "Mame Diarra Fall" };
  addProspect({ id: "SAT-P-0101", ...mame, companyName: "Hôtel La Résidence", contactName: "Abdoulaye Sarr", phone: "+221 33 961 12 60", sector: "Hôtellerie & Tourisme", city: "Saint-Louis", clientNeed: "Centrale solaire 20 kVA et vidéosurveillance", estimatedBudgetFCFA: 4_500_000, status: "PAYE", createdAt: daysAgo(90), updatedAt: daysAgo(40) });
  addProspect({ id: "SAT-P-0102", ...mame, companyName: "Lycée Ameth Fall", contactName: "M. Diop", phone: "+221 77 410 22 18", sector: "Écoles", city: "Saint-Louis", clientNeed: "Salle informatique de 30 postes", estimatedBudgetFCFA: 3_200_000, status: "CONTACTE", createdAt: daysAgo(6) });

  if (!data.commissions.some((c) => c.id === "COM-0101")) {
    data.commissions.push({ id: "COM-0101", ambassadorId: "SAT-AMB-0021", ambassadorName: "Mame Diarra Fall", prospectId: "SAT-P-0101", projectName: "Centrale solaire et vidéosurveillance", clientName: "Hôtel La Résidence", projectAmountFCFA: 4_200_000, commissionRatePercent: 15, commissionAmountFCFA: 630_000, status: "COMMISSION_VALIDEE", createdAt: daysAgo(40) });
  }
  if (!data.payouts.some((p) => p.id === "RET-0101")) {
    data.payouts.push({ id: "RET-0101", ambassadorId: "SAT-AMB-0021", ambassadorName: "Mame Diarra Fall", amountFCFA: 300_000, payoutMethod: "WAVE", payoutPhone: "+221 77 642 18 90", status: "PAYE", transactionRef: "WAVE-T8F3K21Q", notes: "Premier versement", requestedAt: daysAgo(30), processedAt: daysAgo(28) });
  }

  marked[SEED_MARK] = true;
  commit();
}

if (typeof window !== "undefined") {
  try {
    ensureAmbassadorsSeed(db());
  } catch {
    // stockage indisponible : le complément sera ajouté à la première requête
  }
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const NOT_AMBASSADOR = "Accès réservé aux ambassadeurs validés : votre candidature n'a pas encore été validée.";
const FORBIDDEN_PROSPECT = "Accès refusé : ce prospect n'est pas rattaché à votre matricule.";
const EARNED_COMMISSION: readonly string[] = EARNED_COMMISSION_STATUSES;

const sum = <T,>(items: T[], pick: (i: T) => number | undefined) => items.reduce((s, i) => s + (Number(pick(i)) || 0), 0);
const apps = (data: MockDbData) => data.ambassadorApplications as Application[];

/** 400 avec erreurs par champ (même forme que les autres domaines). */
function invalid(errors: Record<string, string>): MockResponse {
  const first = Object.values(errors)[0] || "Données invalides.";
  return fail(400, first, { fieldErrors: errors });
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter((w) => /^\p{L}/u.test(w))
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** Candidature de l'appelant : rattachée par userId, sinon (anciennes candidatures) par téléphone. VALIDE privilégiée. */
function callerApplication(ctx: MockContext): Application | null {
  const user = ctx.user;
  if (!user) return null;
  const all = apps(ctx.db);
  const linked = all.filter((a) => a.userId === user.id);
  const candidates = linked.length ? linked : all.filter((a) => !a.userId && cleanPhone(a.phone) === user.cleanPhone);
  return candidates.find((a) => a.status === "VALIDE" && a.ambassadorCode) || candidates[0] || null;
}

interface Scope {
  admin: boolean;
  code: string;
  app: Application | null;
}

/** Périmètre ambassadeur de la requête, ou réponse 403. */
function scopeOf(ctx: MockContext): Scope | MockResponse {
  if (ctx.session?.role === "ADMIN") return { admin: true, code: "", app: null };
  const app = callerApplication(ctx);
  if (!app || app.status !== "VALIDE" || !app.ambassadorCode) return fail(403, NOT_AMBASSADOR);
  return { admin: false, code: app.ambassadorCode, app };
}
const isScope = (s: Scope | MockResponse): s is Scope => "admin" in s;

const ownsProspect = (scope: Scope, p: AmbassadorProspectDTO) => p.ambassadorCode === scope.code || p.ambassadorId === scope.code;
const ownsMoney = (code: string, item: { ambassadorId: string }) => item.ambassadorId === code;

function summaryFor(data: MockDbData, code: string): AmbassadorCommissionSummaryDTO {
  // Règle du domaine Ambassadeurs : solde = commissions acquises − retraits payés − retraits demandés.
  return ambassadorBalance(
    data.commissions.filter((c) => ownsMoney(code, c)),
    data.payouts.filter((p) => ownsMoney(code, p))
  );
}

function nextMatricule(data: MockDbData): string {
  return nextMatriculeOf(apps(data).map((a) => a.ambassadorCode));
}

/** Taux par défaut selon le montant signé (barème du programme). */

const normPhone = (v?: string) => cleanPhone(v || "");
const normName = (v?: string) => (v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** Applique la portée et envoie la réponse ; enveloppe commune des handlers du domaine. */
function scoped(handler: (ctx: MockContext, scope: Scope) => MockResponse): (ctx: MockContext) => MockResponse {
  return (ctx) => {
    ensureAmbassadorsSeed(ctx.db);
    const scope = scopeOf(ctx);
    if (!isScope(scope)) return scope;
    return handler(ctx, scope);
  };
}

const withSeed =
  (handler: (ctx: MockContext) => MockResponse) =>
  (ctx: MockContext): MockResponse => {
    ensureAmbassadorsSeed(ctx.db);
    return handler(ctx);
  };

const byDateDesc = <T extends { createdAt?: string }>(a: T, b: T) => (b.createdAt || "").localeCompare(a.createdAt || "");

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export const ambassadorsRoutes: MockRoute[] = [
  /* ---------- Candidatures ---------- */
  {
    method: "POST",
    path: "/api/ambassadors/apply",
    auth: "public",
    handler: withSeed((ctx) => {
      if (!registrationsOpen(ctx.db, "AMBASSADOR")) return fail(403, REGISTRATIONS_CLOSED);
      const res = validate(ambassadorApplySchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const body = res.data;
      const phone9 = normPhone(body.phone);
      const existing = apps(ctx.db).find(
        (a) => ["EN_ATTENTE", "VALIDE", "SUSPENDU", "COMPLEMENT_DEMANDE"].includes(a.status) && (normPhone(a.phone) === phone9 || a.email.toLowerCase() === body.email)
      );
      if (existing) {
        return fail(409, existing.status === "VALIDE" ? "Ce téléphone ou cet email appartient déjà à un ambassadeur du réseau." : "Une candidature est déjà enregistrée pour ce téléphone ou cet email : elle est en cours d'étude.", {
          applicationStatus: existing.status,
        });
      }
      const now = new Date().toISOString();
      const app: Application = {
        id: newId("AMB-APP"),
        fullName: body.fullName,
        email: body.email,
        phone: body.phone,
        country: body.country,
        city: body.city,
        profession: body.profession,
        experience: body.experience,
        skills: body.skills || [],
        contactDomains: body.contactDomains,
        socialNetworks: body.socialNetworks || {},
        motivation: body.motivation,
        cvUrl: body.cvUrl,
        linkedinUrl: body.linkedinUrl,
        portfolioUrl: body.portfolioUrl,
        githubUrl: body.githubUrl,
        avatarUrl: body.avatarUrl,
        status: "EN_ATTENTE",
        createdAt: now,
        ...(ctx.user ? { userId: ctx.user.id } : {}),
      };
      apps(ctx.db).push(app);
      audit(ctx.user?.id || "public", "ambassador.apply", app.id, app.fullName);
      commit();
      return ok({ application: app, message: "Votre candidature a été enregistrée avec succès." });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/applications",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => ok({ applications: [...apps(ctx.db)].sort(byDateDesc) })),
  },
  {
    method: "POST",
    path: "/api/ambassadors/applications/:id/status",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const app = apps(ctx.db).find((a) => a.id === ctx.params.id);
      if (!app) return fail(404, "Candidature introuvable.");
      const res = validate(applicationDecisionSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const body = res.data;
      const now = new Date().toISOString();

      if (body.status === "VALIDE") {
        const code = body.ambassadorCode || app.ambassadorCode || nextMatricule(ctx.db);
        if (app.ambassadorCode && app.ambassadorCode !== code && app.validatedAt) {
          return fail(409, `Cet ambassadeur a déjà le matricule ${app.ambassadorCode} : un matricule attribué ne change pas.`, { fieldErrors: { ambassadorCode: "Matricule déjà attribué." } });
        }
        if (apps(ctx.db).some((a) => a.id !== app.id && a.ambassadorCode === code)) {
          return fail(409, `Le matricule ${code} est déjà attribué à un autre ambassadeur.`, { fieldErrors: { ambassadorCode: "Matricule déjà attribué." } });
        }
        if (!app.userId) {
          const phone9 = normPhone(app.phone);
          const user = ctx.db.users.find((u) => u.cleanPhone === phone9) || ctx.db.users.find((u) => u.email.toLowerCase() === app.email.toLowerCase());
          if (user) app.userId = user.id;
        }
        app.ambassadorCode = code;
        app.tier = body.tier || app.tier || "SILVER";
        app.commissionRatePercent = body.commissionRatePercent ?? app.commissionRatePercent ?? 12;
        if (!app.validatedAt) app.validatedAt = now;
        delete app.suspendedAt;
      } else if (body.status === "SUSPENDU") {
        if (app.status !== "VALIDE") return fail(409, "Seul un ambassadeur validé peut être suspendu.");
        app.suspendedAt = now;
      } else {
        // REFUSE / COMPLEMENT_DEMANDE : uniquement avant validation
        if (app.status === "VALIDE" || app.status === "SUSPENDU") {
          return fail(409, "Cet ambassadeur a déjà été validé : utilisez la suspension pour désactiver son matricule.");
        }
      }
      app.status = body.status;
      if (body.feedbackNotes !== undefined) app.feedbackNotes = body.feedbackNotes;
      app.updatedAt = now;
      audit(ctx.user!.id, `ambassador.application.${body.status.toLowerCase()}`, app.id, app.ambassadorCode || app.fullName);
      commit();
      const label: Record<string, string> = { VALIDE: "validée", REFUSE: "refusée", COMPLEMENT_DEMANDE: "complément demandé", SUSPENDU: "ambassadeur suspendu" };
      return ok({ application: app, message: `Candidature de ${app.fullName} : ${label[body.status]}.` });
    }),
  },

  /* ---------- Fiche de l'ambassadeur connecté + vérification publique ---------- */
  {
    method: "GET",
    path: "/api/ambassadors/me",
    auth: "user",
    handler: withSeed((ctx) => {
      const app = callerApplication(ctx);
      if (!app || app.status !== "VALIDE" || !app.ambassadorCode) {
        const error = !app
          ? "Aucune candidature d'ambassadeur n'est associée à votre compte."
          : app.status === "SUSPENDU"
            ? "Votre matricule d'ambassadeur est suspendu. Contactez l'équipe SEN AURA TECH."
            : app.status === "REFUSE"
              ? "Votre candidature d'ambassadeur n'a pas été retenue."
              : "Votre candidature d'ambassadeur est en cours d'étude : votre espace s'ouvrira dès sa validation.";
        return fail(404, error, { applicationStatus: app?.status ?? null });
      }
      const ambassador: AmbassadorMeDTO = {
        applicationId: app.id,
        ambassadorCode: app.ambassadorCode,
        fullName: app.fullName,
        email: app.email,
        phone: app.phone,
        city: app.city,
        photoUrl: app.avatarUrl || null,
        tier: app.tier || null,
        commissionRatePercent: app.commissionRatePercent ?? null,
        status: "VALIDE",
        validatedAt: app.validatedAt || null,
      };
      return ok({ ambassador });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/directory",
    auth: "public",
    handler: withSeed((ctx) => {
      const ambassadors: AmbassadorPublicCardDTO[] = apps(ctx.db)
        .filter((a) => a.status === "VALIDE" && a.ambassadorCode)
        .sort((x, y) => String(x.validatedAt || "").localeCompare(String(y.validatedAt || "")))
        .slice(0, 48)
        .map((a) => ({
          matricule: a.ambassadorCode!,
          fullName: a.fullName,
          initials: initialsOf(a.fullName),
          photoUrl: a.avatarUrl || null,
          city: a.city || "Sénégal",
          active: true,
          status: "ACTIF",
          memberSince: a.validatedAt || null,
        }));
      return ok({ ambassadors });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/verify/:code",
    auth: "public",
    handler: withSeed((ctx) => {
      const parsed = matriculeSchema.safeParse(ctx.params.code || "");
      const notFound = fail(404, "Ambassadeur introuvable : aucun ambassadeur officiel SEN AURA TECH ne porte ce matricule.");
      if (!parsed.success) return notFound;
      const app = apps(ctx.db).find((a) => (a.ambassadorCode || "").toUpperCase() === parsed.data && ["VALIDE", "SUSPENDU"].includes(a.status));
      if (!app || !app.ambassadorCode) return notFound;
      const active = app.status === "VALIDE";
      const ambassador: AmbassadorPublicCardDTO = {
        matricule: app.ambassadorCode,
        fullName: app.fullName,
        initials: initialsOf(app.fullName),
        photoUrl: app.avatarUrl || null,
        city: app.city || "Sénégal",
        active,
        status: active ? "ACTIF" : "INACTIF",
        memberSince: app.validatedAt || null,
      };
      return ok({ ambassador });
    }),
  },

  /* ---------- Prospects ---------- */
  {
    method: "GET",
    path: "/api/ambassadors/prospects",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const filter = (ctx.query.get("ambassadorCode") || "").toUpperCase();
      const list = ctx.db.prospects.filter((p) => !filter || p.ambassadorCode === filter || p.ambassadorId === filter);
      return ok({ prospects: [...list].sort(byDateDesc) });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/prospects/:ambassadorCode",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const code = (ctx.params.ambassadorCode || "").toUpperCase();
      if (!scope.admin && code !== scope.code) return fail(403, "Accès refusé : vous ne pouvez consulter que les prospects de votre matricule.");
      const list = ctx.db.prospects.filter((p) => (scope.admin ? p.ambassadorCode === code || p.ambassadorId === code : ownsProspect(scope, p)));
      return ok({ prospects: [...list].sort(byDateDesc) });
    }),
  },
  {
    method: "POST",
    path: "/api/ambassadors/prospects",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const res = scope.admin ? validate(adminProspectCreateSchema, ctx.body) : validate(prospectCreateSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const body = res.data as ReturnType<typeof adminProspectCreateSchema.parse>;

      let owner: Application | null = scope.app;
      if (scope.admin) {
        owner = apps(ctx.db).find((a) => a.ambassadorCode === body.ambassadorCode && a.status === "VALIDE") || null;
        if (!owner) return invalid({ ambassadorCode: "Aucun ambassadeur actif ne porte ce matricule." });
      }
      const code = owner!.ambassadorCode!;

      const phone9 = normPhone(body.phone);
      const company = normName(body.companyName);
      const existing = ctx.db.prospects.find((p) => normPhone(p.phone) === phone9 || normName(p.companyName) === company);
      if (existing) {
        const mine = existing.ambassadorCode === code;
        return fail(409, "Ce prospect est déjà enregistré dans le réseau.", {
          conflict: true,
          existingProspectCode: existing.id,
          registeredAt: existing.createdAt,
          registeredByAmbassador: mine ? "Vous-même" : scope.admin ? `${existing.ambassadorName || existing.ambassadorCode} (${existing.ambassadorCode})` : "Un autre ambassadeur du réseau",
        });
      }
      const prospect: AmbassadorProspectDTO = {
        id: newId("SAT-P"),
        ambassadorId: code,
        ambassadorCode: code,
        ambassadorName: owner!.fullName,
        companyName: body.companyName,
        contactName: body.contactName,
        phone: body.phone,
        email: body.email,
        sector: body.sector,
        city: body.city,
        clientNeed: body.clientNeed,
        estimatedBudgetFCFA: body.estimatedBudgetFCFA ?? 0,
        source: body.source || (scope.admin ? "Déclaré par l'administration" : "Prospection directe"),
        notes: body.notes,
        status: "NOUVEAU",
        createdAt: new Date().toISOString(),
      };
      ctx.db.prospects.push(prospect);
      audit(ctx.user!.id, "ambassador.prospect.create", prospect.id, `${code} · ${prospect.companyName}`);
      commit();
      return ok({ prospect, message: `Prospect « ${prospect.companyName} » enregistré sous ${prospect.id} et protégé au matricule ${code}.` });
    }),
  },
  {
    method: "PUT",
    path: "/api/ambassadors/prospects/:id",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const p = ctx.db.prospects.find((x) => x.id === ctx.params.id);
      if (!p) return fail(404, "Prospect introuvable.");
      if (!scope.admin && !ownsProspect(scope, p)) return fail(403, FORBIDDEN_PROSPECT);
      const res = validate(prospectUpdateSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const { companyName, ...rest } = res.data;
      if (companyName !== undefined && companyName !== p.companyName) {
        if (!scope.admin) return fail(403, "Le nom de l'entreprise d'un prospect déclaré ne peut être corrigé que par l'équipe SEN AURA TECH.", { fieldErrors: { companyName: "Modification réservée à l'équipe." } });
        p.companyName = companyName;
      }
      for (const [k, v] of Object.entries(rest)) if (v !== undefined) (p as any)[k] = v;
      p.updatedAt = new Date().toISOString();
      commit();
      return ok({ prospect: p, message: `Prospect « ${p.companyName} » mis à jour.` });
    }),
  },
  {
    method: "DELETE",
    path: "/api/ambassadors/prospects/:id",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const idx = ctx.db.prospects.findIndex((x) => x.id === ctx.params.id);
      if (idx < 0) return fail(404, "Prospect introuvable.");
      const p = ctx.db.prospects[idx]!;
      if (!scope.admin && !ownsProspect(scope, p)) return fail(403, FORBIDDEN_PROSPECT);
      if ((ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(p.status) || ctx.db.commissions.some((c) => c.prospectId === p.id && c.status !== "ANNULEE")) {
        return fail(409, "Ce projet est signé (commission liée) : il ne peut pas être supprimé.");
      }
      ctx.db.prospects.splice(idx, 1);
      audit(ctx.user!.id, "ambassador.prospect.delete", p.id, p.companyName);
      commit();
      return ok({ message: `Prospect « ${p.companyName} » supprimé.` });
    }),
  },
  {
    method: "PUT",
    path: "/api/ambassadors/prospects/:id/status",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const p = ctx.db.prospects.find((x) => x.id === ctx.params.id);
      if (!p) return fail(404, "Prospect introuvable.");
      if (!scope.admin && !ownsProspect(scope, p)) return fail(403, FORBIDDEN_PROSPECT);
      const res = validate(prospectStatusSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const { status, signedAmountFCFA, commissionRatePercent } = res.data;
      // Règles du domaine Ambassadeurs : « signé » / « payé » réservés à l'admin ; cycle des commissions.
      const refused = checkProspectStatusChange(p.status as ProspectStatus, status as ProspectStatus, scope.admin);
      if (refused) return fail(403, refused);

      const now = new Date().toISOString();
      let commission: AmbassadorCommissionDTO | undefined = ctx.db.commissions.find((c) => c.prospectId === p.id && c.status !== "ANNULEE");
      if (status === "PROJET_SIGNE" || status === "PAYE") {
        const ambassador = apps(ctx.db).find((a) => a.ambassadorCode === p.ambassadorCode);
        const amount = signedAmountFCFA ?? commission?.projectAmountFCFA ?? p.estimatedBudgetFCFA;
        // Vérifié AVANT toute modification : rien n'est enregistré si le montant manque.
        if (!amount || amount <= 0) return invalid({ signedAmountFCFA: "Indiquez le montant du contrat signé." });
        const rate = commissionRatePercent ?? commission?.commissionRatePercent ?? ambassador?.commissionRatePercent ?? defaultCommissionRate(amount);
        if (!commission) {
          commission = {
            id: newId("COM"),
            ambassadorId: p.ambassadorCode || p.ambassadorId,
            ambassadorName: p.ambassadorName,
            prospectId: p.id,
            projectName: p.clientNeed || "Projet",
            clientName: p.companyName,
            projectAmountFCFA: amount,
            commissionRatePercent: rate,
            commissionAmountFCFA: commissionAmount(amount, rate),
            status: "EN_ATTENTE_PAIEMENT_CLIENT",
            createdAt: now,
          };
          ctx.db.commissions.push(commission);
        } else if (signedAmountFCFA !== undefined || commissionRatePercent !== undefined) {
          commission.projectAmountFCFA = amount;
          commission.commissionRatePercent = rate;
          commission.commissionAmountFCFA = commissionAmount(amount, rate);
        }
      }
      p.status = status;
      p.updatedAt = now;
      if (commission) {
        const nextStatus = commissionStatusAfter(status as ProspectStatus, commission.status as CommissionStatus);
        if (nextStatus) commission.status = nextStatus;
      }
      audit(ctx.user!.id, "ambassador.prospect.status", p.id, status);
      commit();
      return ok({ prospect: p, commission, message: `Étape du prospect « ${p.companyName} » mise à jour.` });
    }),
  },

  /* ---------- Commissions ---------- */
  {
    method: "GET",
    path: "/api/ambassadors/commissions",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => ok({ commissions: [...ctx.db.commissions].sort(byDateDesc) })),
  },
  {
    method: "GET",
    path: "/api/ambassadors/commissions/:ambassadorCode",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const code = (ctx.params.ambassadorCode || "").toUpperCase();
      if (!scope.admin && code !== scope.code) return fail(403, "Accès refusé : vous ne pouvez consulter que les commissions de votre matricule.");
      const commissions = ctx.db.commissions.filter((c) => ownsMoney(code, c)).sort(byDateDesc);
      const payouts = ctx.db.payouts.filter((p) => ownsMoney(code, p)).sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
      return ok({ commissions, payouts, summary: summaryFor(ctx.db, code) });
    }),
  },

  /* ---------- Retraits ---------- */
  {
    method: "POST",
    path: "/api/ambassadors/payouts/request",
    auth: "user",
    handler: scoped((ctx, scope) => {
      if (scope.admin) return fail(403, "Les demandes de retrait sont faites par l'ambassadeur depuis son espace.");
      const res = validate(payoutRequestSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const { amountFCFA, payoutMethod, payoutPhone } = res.data;
      const summary = summaryFor(ctx.db, scope.code);
      const refusedPayout = checkAmbassadorPayout(amountFCFA, summary.availableForWithdrawalFCFA, minWithdrawal(ctx.db));
      if (refusedPayout) {
        const max = summary.availableForWithdrawalFCFA.toLocaleString("fr-FR");
        return invalid({ amountFCFA: amountFCFA > summary.availableForWithdrawalFCFA ? `Montant supérieur à votre solde disponible (${max} FCFA).` : refusedPayout });
      }
      const payout: AmbassadorPayoutDTO = {
        id: newId("RET"),
        ambassadorId: scope.code,
        ambassadorName: scope.app!.fullName,
        amountFCFA,
        payoutMethod,
        payoutPhone,
        status: "EN_ATTENTE",
        requestedAt: new Date().toISOString(),
      };
      ctx.db.payouts.push(payout);
      audit(ctx.user!.id, "ambassador.payout.request", payout.id, `${scope.code} · ${amountFCFA} FCFA`);
      commit();
      return ok({ payout, summary: summaryFor(ctx.db, scope.code), message: "Demande de retrait enregistrée. L'équipe financière vous communiquera la référence du versement." });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/payouts",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => ok({ payouts: [...ctx.db.payouts].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || "")) })),
  },
  {
    method: "POST",
    path: "/api/ambassadors/payouts/:id/process",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const payout = ctx.db.payouts.find((p) => p.id === ctx.params.id);
      if (!payout) return fail(404, "Demande de retrait introuvable.");
      if (payout.status !== "EN_ATTENTE") return fail(409, "Cette demande de retrait a déjà été traitée.");
      const res = validate(payoutProcessSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const { decision, transactionRef, notes } = res.data;
      if (decision === "PAYE") {
        const ref = transactionRef!.toUpperCase();
        if (ctx.db.payouts.some((p) => p.id !== payout.id && (p.transactionRef || "").toUpperCase() === ref)) {
          return fail(409, "Cette référence de transaction est déjà enregistrée pour un autre versement.", { fieldErrors: { transactionRef: "Référence déjà utilisée." } });
        }
        payout.transactionRef = transactionRef;
      }
      payout.status = decision;
      payout.notes = notes;
      payout.processedAt = new Date().toISOString();
      audit(ctx.user!.id, `ambassador.payout.${decision === "PAYE" ? "paid" : "rejected"}`, payout.id, transactionRef || notes);
      commit();
      return ok({ payout, message: decision === "PAYE" ? `Versement enregistré (réf. ${transactionRef}).` : "Demande de retrait rejetée." });
    }),
  },

  /* ---------- Classement & statistiques ---------- */
  {
    method: "GET",
    path: "/api/ambassadors/leaderboard",
    auth: "user",
    handler: scoped((ctx) => {
      const rows = apps(ctx.db)
        .filter((a) => a.status === "VALIDE" && a.ambassadorCode)
        .map((a) => {
          const code = a.ambassadorCode!;
          const prospects = ctx.db.prospects.filter((p) => p.ambassadorCode === code || p.ambassadorId === code);
          return {
            code,
            name: a.fullName,
            city: a.city || "",
            prospectsCount: prospects.length,
            projectsCount: prospects.filter((p) => (ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(p.status)).length,
            commissionsEarnedFCFA: sum(ctx.db.commissions.filter((c) => ownsMoney(code, c) && EARNED_COMMISSION.includes(c.status)), (c) => c.commissionAmountFCFA),
          };
        })
        .sort((x, y) => y.commissionsEarnedFCFA - x.commissionsEarnedFCFA || y.projectsCount - x.projectsCount || y.prospectsCount - x.prospectsCount);
      const leaderboard: AmbassadorLeaderboardRowDTO[] = rows.map((r, i) => ({ ...r, rank: i + 1, badge: i === 0 ? "Meilleur apporteur" : r.projectsCount > 0 ? "Apporteur confirmé" : "Challenger" }));
      return ok({ leaderboard });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/stats",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const all = apps(ctx.db);
      const pending = ctx.db.payouts.filter((p) => p.status === "EN_ATTENTE");
      const stats: AmbassadorStatsDTO = {
        totalAmbassadors: all.filter((a) => a.status === "VALIDE").length,
        suspendedAmbassadors: all.filter((a) => a.status === "SUSPENDU").length,
        pendingApplications: all.filter((a) => a.status === "EN_ATTENTE").length,
        totalProspects: ctx.db.prospects.length,
        signedDeals: ctx.db.prospects.filter((p) => (ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(p.status)).length,
        totalPipelineFCFA: sum(ctx.db.prospects, (p) => p.estimatedBudgetFCFA),
        totalCommissionsFCFA: sum(ctx.db.commissions.filter((c) => EARNED_COMMISSION.includes(c.status)), (c) => c.commissionAmountFCFA),
        totalPaidOutFCFA: sum(ctx.db.payouts.filter((p) => p.status === "PAYE"), (p) => p.amountFCFA),
        pendingPayoutsCount: pending.length,
        pendingPayoutsAmountFCFA: sum(pending, (p) => p.amountFCFA),
      };
      return ok({ stats });
    }),
  },
];

