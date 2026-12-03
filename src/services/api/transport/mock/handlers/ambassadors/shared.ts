/** Faux serveur (ambassadors) : données et outils communs aux routes du domaine. */
import type { AmbassadorProspectDTO } from "../../../../contract/types";
import type { AmbassadorCommissionSummaryDTO } from "../../../../contract/domains/ambassadors";
import { ADMIN_ONLY_PROSPECT_STATUSES } from "../../../../contract/domains/ambassadors.schemas";
import {
  EARNED_COMMISSION_STATUSES,
  ambassadorBalance,
  nextMatricule as nextMatriculeOf,
} from "@/domains/ambassadeurs";
import { cleanPhone, commit, db, type MockDbData } from "../../db";
import { fail, type MockContext, type MockResponse } from "../../router";

export type Application = MockDbData["ambassadorApplications"][number] & { validatedAt?: string; suspendedAt?: string };

/* ------------------------------------------------------------------ */
/* Données de démonstration complémentaires (idempotent)               */
/* ------------------------------------------------------------------ */

export const SEED_MARK = "__ambassadorsSeedV1";
export const SEED_FIX_V2 = "__ambassadorsSeedFixV2";
export const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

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
    if (
      ndar &&
      !(ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(ndar.status) &&
      data.commissions.some((c) => c.prospectId === ndar.id && c.status !== "ANNULEE")
    ) {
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
  addProspect({
    id: "SAT-P-0101",
    ...mame,
    companyName: "Hôtel La Résidence",
    contactName: "Abdoulaye Sarr",
    phone: "+221 33 961 12 60",
    sector: "Hôtellerie & Tourisme",
    city: "Saint-Louis",
    clientNeed: "Centrale solaire 20 kVA et vidéosurveillance",
    estimatedBudgetFCFA: 4_500_000,
    status: "PAYE",
    createdAt: daysAgo(90),
    updatedAt: daysAgo(40),
  });
  addProspect({
    id: "SAT-P-0102",
    ...mame,
    companyName: "Lycée Ameth Fall",
    contactName: "M. Diop",
    phone: "+221 77 410 22 18",
    sector: "Écoles",
    city: "Saint-Louis",
    clientNeed: "Salle informatique de 30 postes",
    estimatedBudgetFCFA: 3_200_000,
    status: "CONTACTE",
    createdAt: daysAgo(6),
  });

  if (!data.commissions.some((c) => c.id === "COM-0101")) {
    data.commissions.push({
      id: "COM-0101",
      ambassadorId: "SAT-AMB-0021",
      ambassadorName: "Mame Diarra Fall",
      prospectId: "SAT-P-0101",
      projectName: "Centrale solaire et vidéosurveillance",
      clientName: "Hôtel La Résidence",
      projectAmountFCFA: 4_200_000,
      commissionRatePercent: 15,
      commissionAmountFCFA: 630_000,
      status: "COMMISSION_VALIDEE",
      createdAt: daysAgo(40),
    });
  }
  if (!data.payouts.some((p) => p.id === "RET-0101")) {
    data.payouts.push({
      id: "RET-0101",
      ambassadorId: "SAT-AMB-0021",
      ambassadorName: "Mame Diarra Fall",
      amountFCFA: 300_000,
      payoutMethod: "WAVE",
      payoutPhone: "+221 77 642 18 90",
      status: "PAYE",
      transactionRef: "WAVE-T8F3K21Q",
      notes: "Premier versement",
      requestedAt: daysAgo(30),
      processedAt: daysAgo(28),
    });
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

export const NOT_AMBASSADOR = "Accès réservé aux ambassadeurs validés : votre candidature n'a pas encore été validée.";
export const FORBIDDEN_PROSPECT = "Accès refusé : ce prospect n'est pas rattaché à votre matricule.";
export const EARNED_COMMISSION: readonly string[] = EARNED_COMMISSION_STATUSES;

export const sum = <T>(items: T[], pick: (i: T) => number | undefined) =>
  items.reduce((s, i) => s + (Number(pick(i)) || 0), 0);
export const apps = (data: MockDbData) => data.ambassadorApplications as Application[];

/** 400 avec erreurs par champ (même forme que les autres domaines). */
export function invalid(errors: Record<string, string>): MockResponse {
  const first = Object.values(errors)[0] || "Données invalides.";
  return fail(400, first, { fieldErrors: errors });
}

export function initialsOf(name: string): string {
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
export function callerApplication(ctx: MockContext): Application | null {
  const user = ctx.user;
  if (!user) return null;
  const all = apps(ctx.db);
  const linked = all.filter((a) => a.userId === user.id);
  const candidates = linked.length ? linked : all.filter((a) => !a.userId && cleanPhone(a.phone) === user.cleanPhone);
  return candidates.find((a) => a.status === "VALIDE" && a.ambassadorCode) || candidates[0] || null;
}

export interface Scope {
  admin: boolean;
  code: string;
  app: Application | null;
}

/** Périmètre ambassadeur de la requête, ou réponse 403. */
export function scopeOf(ctx: MockContext): Scope | MockResponse {
  if (ctx.session?.role === "ADMIN") return { admin: true, code: "", app: null };
  const app = callerApplication(ctx);
  if (!app || app.status !== "VALIDE" || !app.ambassadorCode) return fail(403, NOT_AMBASSADOR);
  return { admin: false, code: app.ambassadorCode, app };
}
export const isScope = (s: Scope | MockResponse): s is Scope => "admin" in s;

export const ownsProspect = (scope: Scope, p: AmbassadorProspectDTO) =>
  p.ambassadorCode === scope.code || p.ambassadorId === scope.code;
export const ownsMoney = (code: string, item: { ambassadorId: string }) => item.ambassadorId === code;

export function summaryFor(data: MockDbData, code: string): AmbassadorCommissionSummaryDTO {
  // Règle du domaine Ambassadeurs : solde = commissions acquises − retraits payés − retraits demandés.
  return ambassadorBalance(
    data.commissions.filter((c) => ownsMoney(code, c)),
    data.payouts.filter((p) => ownsMoney(code, p)),
  );
}

export function nextMatricule(data: MockDbData): string {
  return nextMatriculeOf(apps(data).map((a) => a.ambassadorCode));
}

/** Taux par défaut selon le montant signé (barème du programme). */

export const normPhone = (v?: string) => cleanPhone(v || "");
export const normName = (v?: string) =>
  (v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** Applique la portée et envoie la réponse ; enveloppe commune des handlers du domaine. */
export function scoped(handler: (ctx: MockContext, scope: Scope) => MockResponse): (ctx: MockContext) => MockResponse {
  return (ctx) => {
    ensureAmbassadorsSeed(ctx.db);
    const scope = scopeOf(ctx);
    if (!isScope(scope)) return scope;
    return handler(ctx, scope);
  };
}

export const withSeed =
  (handler: (ctx: MockContext) => MockResponse) =>
  (ctx: MockContext): MockResponse => {
    ensureAmbassadorsSeed(ctx.db);
    return handler(ctx);
  };

export const byDateDesc = <T extends { createdAt?: string }>(a: T, b: T) =>
  (b.createdAt || "").localeCompare(a.createdAt || "");
