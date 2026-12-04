/** Faux serveur, domaine a : collections propres au domaine et outils communs aux routes. */
import {
  POLE_VALUES,
  type InvoiceDocumentDTO,
  type PartnerDTO,
  type PartnerPayoutDTO,
  type PartnerStatsDTO,
  type QuoteDTO,
} from "../../../../contract/domains/quotes";
import { validate, type z } from "@/shared/validation";
import { commit, type MockDbData, type MockPartner, type MockUser } from "../../db";
import { fail, type MockContext, type MockResponse } from "../../router";

/* ------------------------------------------------------------------ */
/* Collections du domaine                                              */
/* ------------------------------------------------------------------ */

export interface CvSubmission {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  speciality: string;
  experienceLevel: string;
  linkedinUrl?: string;
  bioSkills?: string;
  cvUrl?: string;
  cvFileName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface StoredInvoice extends InvoiceDocumentDTO {
  ownerId: string;
  sourceId?: string;
  createdAt: string;
}

export interface ArchivedDocument {
  id: string;
  ownerId: string;
  documentType: string;
  documentId: string;
  /** URL courte uniquement (les data URL du mode démo ne sont pas recopiées). */
  url: string;
  publicId?: string;
  createdAt: string;
}

export interface OutboxMessage {
  id: string;
  channel: "EMAIL" | "WHATSAPP" | "PRO_RECEIPT";
  senderId: string | null;
  to: string;
  subject?: string;
  body?: string;
  templateName?: string;
  status: "EN_FILE";
  createdAt: string;
}

export type PartnerPayoutRow = PartnerPayoutDTO;

export interface DomainA {
  cvSubmissions: CvSubmission[];
  invoices: StoredInvoice[];
  documentArchive: ArchivedDocument[];
  outbox: OutboxMessage[];
  partnerPayouts: PartnerPayoutRow[];
}

export const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

/** Ajoute (une seule fois) les collections et données de démo du domaine. */
export function domainA(d: MockDbData): MockDbData & DomainA {
  const x = d as MockDbData & Partial<DomainA>;
  let changed = false;
  if (!x.cvSubmissions) {
    x.cvSubmissions = [
      {
        id: "CV-0001",
        fullName: "Khady Mbengue",
        email: "khady.mbengue@example.sn",
        phone: "+221 77 845 12 30",
        speciality: "Développement web & mobile",
        experienceLevel: "Intermédiaire (2-4 ans)",
        linkedinUrl: "https://www.linkedin.com/in/khady-mbengue",
        bioSkills: "React, React Native, intégration Wave.",
        createdAt: daysAgo(6),
      },
    ];
    changed = true;
  }
  if (!x.invoices) {
    x.invoices = [];
    changed = true;
  }
  if (!x.documentArchive) {
    x.documentArchive = [];
    changed = true;
  }
  if (!x.outbox) {
    x.outbox = [];
    changed = true;
  }
  if (!x.partnerPayouts) {
    x.partnerPayouts = [
      {
        id: "PPAY-001",
        partnerId: "PART-001",
        amountFCFA: 150000,
        method: "WAVE",
        phone: "+221 77 100 00 08",
        status: "PAYE",
        requestedAt: daysAgo(40),
        processedAt: daysAgo(38),
      },
    ];
    changed = true;
  }
  if (changed) commit();
  return x as MockDbData & DomainA;
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

export type Parsed<S extends z.ZodTypeAny> =
  { data: z.output<S>; error?: undefined } | { data?: undefined; error: MockResponse };

/** Revalide le corps avec le schéma du formulaire : 400 + fieldErrors si invalide. */
export function parse<S extends z.ZodTypeAny>(schema: S, body: unknown): Parsed<S> {
  const res = validate(schema, body && typeof body === "object" ? body : {});
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Requête invalide.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

export const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";
export const year = () => new Date().getFullYear();
export const pad = (n: number, size = 4) => String(n).padStart(size, "0");

/** Prochain numéro lisible : PREFIX-AAAA-NNNN. */
export function nextNumber(prefix: string, existing: string[]): string {
  const re = new RegExp(`^${prefix}-${year()}-(\\d+)$`);
  const max = existing.reduce((m, id) => {
    const match = re.exec(id);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  return `${prefix}-${year()}-${pad(max + 1)}`;
}

export const byNewest = <T extends { createdAt?: string; requestedAt?: string }>(a: T, b: T) =>
  (Date.parse(b.createdAt || b.requestedAt || "") || 0) - (Date.parse(a.createdAt || a.requestedAt || "") || 0);

export function findQuote(ctx: MockContext): QuoteDTO | undefined {
  // Devis archivé (« supprimé ») : introuvable pour toutes les routes.
  return (ctx.db.quotes as (QuoteDTO & { archivedAt?: string })[]).find((q) => q.id === ctx.params.id && !q.archivedAt);
}

/** Ambassadeur actif correspondant au matricule (anti-fraude : jamais un code inventé ou inactif). */
export function activeAmbassador(d: MockDbData, matricule: string) {
  const codeUp = matricule.toUpperCase();
  return d.ambassadorApplications.find(
    (a) => (a.ambassadorCode === codeUp || a.id === codeUp) && a.status === "VALIDE",
  );
}

export function partnerOf(d: MockDbData, user: MockUser): MockPartner | undefined {
  return d.partners.find((p) => p.userId === user.id);
}

export function toPartnerDTO(p: MockPartner): PartnerDTO {
  return { ...p };
}

export function partnerStats(d: MockDbData & DomainA, partnerId: string): PartnerStatsDTO {
  const projects = d.partnerProjects.filter((p) => p.partnerId === partnerId);
  const payouts = d.partnerPayouts.filter((p) => p.partnerId === partnerId);
  const sum = (list: { commissionFCFA: number }[]) => list.reduce((s, p) => s + p.commissionFCFA, 0);
  const earned = sum(projects.filter((p) => p.status === "PAYE"));
  const paidOut = payouts.filter((p) => p.status === "PAYE").reduce((s, p) => s + p.amountFCFA, 0);
  const requested = payouts.filter((p) => p.status === "EN_ATTENTE").reduce((s, p) => s + p.amountFCFA, 0);
  return {
    projectsCount: projects.length,
    inProgressCount: projects.filter((p) => p.status === "EN_COURS").length,
    deliveredCount: projects.filter((p) => p.status === "LIVRE").length,
    paidCount: projects.filter((p) => p.status === "PAYE").length,
    // Projet annulé : ni chiffre d'affaires ni commission.
    totalBusinessFCFA: projects.filter((p) => p.status !== "ANNULE").reduce((s, p) => s + p.amountFCFA, 0),
    earnedCommissionFCFA: earned,
    pendingCommissionFCFA: sum(projects.filter((p) => p.status === "LIVRE")),
    forecastCommissionFCFA: sum(projects.filter((p) => p.status === "EN_COURS")),
    paidOutFCFA: paidOut,
    requestedFCFA: requested,
    availableFCFA: Math.max(0, earned - paidOut - requested),
  };
}

/** Partenaire visé par la requête : celui du compte, ou ?partnerId= pour l'admin. */
export function resolvePartner(
  ctx: MockContext,
  { adminNeedsId = false } = {},
): { partnerId: string | null; error?: MockResponse } {
  if (isAdmin(ctx)) {
    const requested = ctx.query.get("partnerId");
    if (requested) {
      if (!ctx.db.partners.some((p) => p.id === requested))
        return { partnerId: null, error: fail(404, "Fiche partenaire introuvable.") };
      return { partnerId: requested };
    }
    const own = partnerOf(ctx.db, ctx.user!);
    if (own) return { partnerId: own.id };
    if (adminNeedsId) return { partnerId: null, error: fail(400, "Précisez le partenaire (?partnerId=).") };
    return { partnerId: null };
  }
  const own = partnerOf(ctx.db, ctx.user!);
  if (!own) return { partnerId: null, error: fail(404, "Aucune fiche partenaire n'est liée à ce compte.") };
  return { partnerId: own.id };
}

export const POLE_SET = new Set<string>(POLE_VALUES);

/** Retire les champs vides pour que les valeurs du compte s'appliquent. */
export function stripEmpty(body: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(body)) if (val !== "" && val !== null && val !== undefined) out[k] = val;
  return out;
}
