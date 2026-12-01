/**
 * Faux serveur — domaine a. Devis, contact (tickets), communauté, partenaires, documents, IA, notifications.
 * Mêmes règles que la future API Rust (voir contract/domains/quotes.ts) : chaque corps est revalidé avec LE schéma
 * zod du formulaire (400 + fieldErrors), propriétaire / rôle / lecture seule (403), 404, 409.
 *
 * Collections propres au domaine (absentes de db.ts) : ajoutées à la base à la volée par `domainA()`
 * (idempotent, survit à une remise à zéro de la base de démo).
 */
import { DUPLICATE_WINDOW_MS, checkClientCancellation, checkClientDecision, checkProposal, type QuoteStatus } from "@/domains/devis";
import type { PoleType, TicketDTO } from "../../../contract/types";
import {
  aiChatSchema,
  cvSubmissionSchema,
  documentArchiveSchema,
  emailSendSchema,
  invoiceGenerateSchema,
  partnerApplySchema,
  partnerPayoutRequestSchema,
  partnerStatusSchema,
  POLE_VALUES,
  proReceiptSchema,
  quoteDecisionSchema,
  quoteProposalSchema,
  quoteSubmitSchema,
  ticketCreateSchema,
  ticketMessageSchema,
  ticketStatusSchema,
  whatsappTemplateSchema,
  type AiChatResponseDTO,
  type InvoiceDocumentDTO,
  type PartnerDTO,
  type PartnerPublicCardDTO,
  partnerVerifySchema,
  type PartnerPayoutDTO,
  type PartnerProjectDTO,
  type PartnerStatsDTO,
  type QuoteDTO,
  type SupportTicketDTO,
} from "../../../contract/domains/quotes";
import { validate, type z } from "@/shared/validation";
import { audit, cleanPhone, commit, newId, type MockDbData, type MockPartner, type MockUser } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";

/* ------------------------------------------------------------------ */
/* Collections du domaine                                              */
/* ------------------------------------------------------------------ */

interface CvSubmission {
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

interface StoredInvoice extends InvoiceDocumentDTO {
  ownerId: string;
  sourceId?: string;
  createdAt: string;
}

interface ArchivedDocument {
  id: string;
  ownerId: string;
  documentType: string;
  documentId: string;
  /** URL courte uniquement (les data URL du mode démo ne sont pas recopiées). */
  url: string;
  publicId?: string;
  createdAt: string;
}

interface OutboxMessage {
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

type PartnerPayoutRow = PartnerPayoutDTO;

interface DomainA {
  cvSubmissions: CvSubmission[];
  invoices: StoredInvoice[];
  documentArchive: ArchivedDocument[];
  outbox: OutboxMessage[];
  partnerPayouts: PartnerPayoutRow[];
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

/** Ajoute (une seule fois) les collections et données de démo du domaine. */
function domainA(d: MockDbData): MockDbData & DomainA {
  const x = d as MockDbData & Partial<DomainA>;
  let changed = false;
  if (!x.cvSubmissions) {
    x.cvSubmissions = [
      { id: "CV-0001", fullName: "Khady Mbengue", email: "khady.mbengue@example.sn", phone: "+221 77 845 12 30", speciality: "Développement web & mobile", experienceLevel: "Intermédiaire (2-4 ans)", linkedinUrl: "https://www.linkedin.com/in/khady-mbengue", bioSkills: "React, React Native, intégration Wave.", createdAt: daysAgo(6) },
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
      { id: "PPAY-001", partnerId: "PART-001", amountFCFA: 150000, method: "WAVE", phone: "+221 77 100 00 08", status: "PAYE", requestedAt: daysAgo(40), processedAt: daysAgo(38) },
    ];
    changed = true;
  }
  if (changed) commit();
  return x as MockDbData & DomainA;
}

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

type Parsed<S extends z.ZodTypeAny> = { data: z.output<S>; error?: undefined } | { data?: undefined; error: MockResponse };

/** Revalide le corps avec le schéma du formulaire : 400 + fieldErrors si invalide. */
function parse<S extends z.ZodTypeAny>(schema: S, body: unknown): Parsed<S> {
  const res = validate(schema, body && typeof body === "object" ? body : {});
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Requête invalide.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";
const year = () => new Date().getFullYear();
const pad = (n: number, size = 4) => String(n).padStart(size, "0");

/** Prochain numéro lisible : PREFIX-AAAA-NNNN. */
function nextNumber(prefix: string, existing: string[]): string {
  const re = new RegExp(`^${prefix}-${year()}-(\\d+)$`);
  const max = existing.reduce((m, id) => {
    const match = re.exec(id);
    return match ? Math.max(m, Number(match[1])) : m;
  }, 0);
  return `${prefix}-${year()}-${pad(max + 1)}`;
}

const byNewest = <T extends { createdAt?: string; requestedAt?: string }>(a: T, b: T) =>
  (Date.parse(b.createdAt || b.requestedAt || "") || 0) - (Date.parse(a.createdAt || a.requestedAt || "") || 0);

function findQuote(ctx: MockContext): QuoteDTO | undefined {
  return (ctx.db.quotes as QuoteDTO[]).find((q) => q.id === ctx.params.id);
}

/** Ambassadeur actif correspondant au matricule (anti-fraude : jamais un code inventé ou inactif). */
function activeAmbassador(d: MockDbData, matricule: string) {
  const codeUp = matricule.toUpperCase();
  return d.ambassadorApplications.find((a) => (a.ambassadorCode === codeUp || a.id === codeUp) && a.status === "VALIDE");
}

function partnerOf(d: MockDbData, user: MockUser): MockPartner | undefined {
  return d.partners.find((p) => p.userId === user.id);
}

function toPartnerDTO(p: MockPartner): PartnerDTO {
  return { ...p };
}

function partnerStats(d: MockDbData & DomainA, partnerId: string): PartnerStatsDTO {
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
    totalBusinessFCFA: projects.reduce((s, p) => s + p.amountFCFA, 0),
    earnedCommissionFCFA: earned,
    pendingCommissionFCFA: sum(projects.filter((p) => p.status === "LIVRE")),
    forecastCommissionFCFA: sum(projects.filter((p) => p.status === "EN_COURS")),
    paidOutFCFA: paidOut,
    requestedFCFA: requested,
    availableFCFA: Math.max(0, earned - paidOut - requested),
  };
}

/** Partenaire visé par la requête : celui du compte, ou ?partnerId= pour l'admin. */
function resolvePartner(ctx: MockContext, { adminNeedsId = false } = {}): { partnerId: string | null; error?: MockResponse } {
  if (isAdmin(ctx)) {
    const requested = ctx.query.get("partnerId");
    if (requested) {
      if (!ctx.db.partners.some((p) => p.id === requested)) return { partnerId: null, error: fail(404, "Fiche partenaire introuvable.") };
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

const POLE_SET = new Set<string>(POLE_VALUES);

/* ------------------------------------------------------------------ */
/* Assistant IA (mode démo)                                            */
/* ------------------------------------------------------------------ */

const DEMO_TAG = "_Mode démo : réponse simulée, aucun modèle d'IA n'est appelé. Les montants sont indicatifs._";
const CTA = "👉 Cliquez sur **« Demander un devis »** sous cette réponse : votre besoin sera pré-rempli et nos équipes vous répondent sous 24 h ouvrées (étude gratuite).";

interface AiTopic {
  test: RegExp;
  pole: PoleType;
  title: string;
  answer: string;
}

const AI_TOPICS: AiTopic[] = [
  {
    test: /(application|appli|app\b|mobile|e-?commerce|site|web|logiciel|erp|wave|orange money|paiement)/i,
    pole: "SOLUTIONS_NUMERIQUES",
    title: "Application web / mobile sur mesure",
    answer:
      "Pour une **application ou un site** avec nos équipes Solutions numériques, voici des ordres de grandeur :\n" +
      "- Site vitrine (5 à 8 pages, bouton WhatsApp) : **350 000 à 600 000 FCFA**, 2 à 4 semaines.\n" +
      "- Boutique e-commerce avec paiement **Wave / Orange Money** : **900 000 à 2 500 000 FCFA**, 4 à 8 semaines.\n" +
      "- Application mobile Android + iOS : **à partir de 2 500 000 FCFA** selon les fonctionnalités.\n" +
      "Inclus : maquettes UI/UX, hébergement sécurisé la 1re année, formation de vos équipes. Option maintenance 12 mois.",
  },
  {
    test: /(solaire|panneau|photovolta|kva|onduleur|batterie|énergie|energie|coupure)/i,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    title: "Installation solaire photovoltaïque",
    answer:
      "Pour une **installation solaire**, nous dimensionnons d'abord vos besoins (appareils, heures d'usage, coupures Senelec) :\n" +
      "- Kit maison 1,5 à 3 kVA (éclairage, TV, frigo) : **1 200 000 à 2 800 000 FCFA** posé.\n" +
      "- Commerce / bureau 5 à 10 kVA avec batteries lithium : **sur étude**, souvent 4 à 9 M FCFA.\n" +
      "Une visite technique gratuite est organisée à Dakar, Thiès, Mbour et Saint-Louis ; ailleurs sur rendez-vous.",
  },
  {
    test: /(caméra|camera|vidéosurveillance|videosurveillance|cctv|alarme|sécurité du local|surveillance)/i,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    title: "Vidéosurveillance",
    answer:
      "Pour la **vidéosurveillance** d'un commerce ou d'une maison :\n" +
      "- Kit 4 caméras IP + enregistreur + accès smartphone : **350 000 à 550 000 FCFA** installé.\n" +
      "- 8 caméras et plus, multi-sites : **sur étude**.\n" +
      "Nos techniciens interviennent sous 5 jours ouvrés ; garantie matériel 12 mois.",
  },
  {
    test: /(réseau|reseau|wi-?fi|fibre|câblage|cablage|baie|internet)/i,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    title: "Réseau, Wi-Fi & câblage",
    answer:
      "Pour un **réseau d'entreprise** (câblage, baie de brassage, Wi-Fi professionnel) :\n" +
      "- Petit bureau (5 à 10 postes) : **300 000 à 700 000 FCFA**.\n" +
      "- Hôtel, école ou multi-étages : **sur étude**, avec plan de couverture Wi-Fi.\n" +
      "Nous livrons la documentation du réseau et un accès de supervision.",
  },
  {
    test: /(formation|former|cours|academy|certif|apprendre|bootcamp|\bia\b|intelligence artificielle|cloud)/i,
    pole: "ACADEMY",
    title: "Formation certifiante",
    answer:
      "SEN AURA **Academy** propose des formations certifiantes, en ligne ou sur site :\n" +
      "- Développement web Full-Stack, IA & automatisation, Cloud, réseaux & cybersécurité.\n" +
      "- Formats : bootcamps intensifs, parcours à votre rythme, ou **formation entreprise sur mesure** pour vos équipes.\n" +
      "Chaque parcours délivre un certificat vérifiable en ligne. Consultez l'onglet Academy ou demandez un programme sur mesure.",
  },
  {
    test: /(plomb|électric|electric|technicien|artisan|prestataire|dépann|depann|climatis|mécanique|mecanique|réparer|reparer)/i,
    pole: "MARKETPLACE",
    title: "Intervention d'un professionnel vérifié",
    answer:
      "Notre **Marketplace** met en relation avec des professionnels vérifiés (électriciens, plombiers, climatisation, informatique…) :\n" +
      "- Profils contrôlés, avis clients, tarifs horaires affichés.\n" +
      "- Réservation en ligne, intervention express possible en moins de 4 h à Dakar.\n" +
      "Vous pouvez réserver directement depuis l'onglet Marketplace, ou demander un devis pour un chantier plus important.",
  },
  {
    test: /(audit|cyber|pentest|conseil|schéma directeur|transformation digitale|stratégie)/i,
    pole: "CONSEIL",
    title: "Audit & conseil IT",
    answer:
      "Notre pôle **Conseil** accompagne PME, ONG et administrations :\n" +
      "- Audit de sécurité informatique (réseau, postes, sauvegardes) : à partir de **600 000 FCFA**.\n" +
      "- Schéma directeur IT, assistance à maîtrise d'ouvrage, transformation digitale.\n" +
      "Livrable : rapport détaillé, plan d'action priorisé et restitution à la direction.",
  },
  {
    test: /(matériel|materiel|ordinateur|laptop|imprimante|boutique|acheter|équipement|equipement)/i,
    pole: "BOUTIQUE",
    title: "Matériel & équipements pro",
    answer:
      "La **Boutique** SEN AURA TECH propose du matériel informatique, solaire et de sécurité (vendeurs vérifiés) :\n" +
      "- Livraison partout au Sénégal, paiement Wave / Orange Money.\n" +
      "- Pour une commande groupée (école, entreprise), demandez un devis : tarifs dégressifs et installation possible.",
  },
];

function demoAiAnswer(message: string): AiChatResponseDTO {
  const docMatch = /--- Document : (.+?) ---\n([\s\S]*)$/.exec(message);
  if (docMatch) {
    const name = docMatch[1];
    const content = docMatch[2].trim();
    const words = content.split(/\s+/).filter(Boolean).length;
    const lines = content.split(/\n+/).map((l) => l.trim()).filter((l) => l.length > 3);
    const keyLines = lines.slice(0, 4).map((l) => `- ${l.slice(0, 140)}${l.length > 140 ? "…" : ""}`).join("\n");
    return {
      demo: true,
      suggestedPole: "CONSEIL",
      suggestedServiceTitle: `Analyse du document ${name}`.slice(0, 150),
      response:
        `${DEMO_TAG}\n\n**Analyse du document « ${name} »** (${words} mots, ${lines.length} lignes utiles).\n\n` +
        `**Premiers éléments relevés :**\n${keyLines || "- Document très court ou vide."}\n\n` +
        "**Recommandations :** vérifiez que le besoin, le budget et le délai sont explicites ; nos consultants peuvent transformer ce document en cahier des charges chiffré.\n\n" +
        CTA,
    };
  }
  const topic = AI_TOPICS.find((t) => t.test.test(message));
  if (topic) {
    return {
      demo: true,
      suggestedPole: topic.pole,
      suggestedServiceTitle: topic.title,
      response: `${DEMO_TAG}\n\n${topic.answer}\n\n${CTA}`,
    };
  }
  if (/(ambassadeur|partenaire|parrain|commission)/i.test(message)) {
    return {
      demo: true,
      response:
        `${DEMO_TAG}\n\nVous pouvez rejoindre notre réseau :\n- **Ambassadeur** : vous recommandez nos services et touchez une commission (jusqu'à 10 %) sur chaque projet signé ; matricule et QR code personnels.\n- **Partenaire** (revendeur, centre de formation, intégrateur) : candidature depuis la page Partenaires.\n\nVous avez aussi un projet à confier ?\n${CTA}`,
    };
  }
  return {
    demo: true,
    response:
      `${DEMO_TAG}\n\nSEN AURA TECH vous accompagne sur 6 pôles :\n` +
      "- **Solutions numériques** : sites, applications, paiements Wave / Orange Money, IA.\n" +
      "- **Infrastructures** : solaire, vidéosurveillance, réseaux & fibre.\n" +
      "- **Conseil** : audit, cybersécurité, transformation digitale.\n" +
      "- **Academy** : formations certifiantes.\n" +
      "- **Marketplace** : professionnels vérifiés près de chez vous.\n" +
      "- **Boutique** : matériel pro livré partout au Sénégal.\n\n" +
      "Précisez votre besoin (type de projet, ville, budget, délai) pour une estimation plus précise.\n\n" +
      CTA,
  };
}

const aiHits = new Map<string, number[]>();

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export const quotesRoutes: MockRoute[] = [
  /* ================= Devis ================= */
  {
    method: "POST",
    path: "/api/quotes/submit",
    auth: "user",
    handler: (ctx) => {
      const user = ctx.user!;
      const admin = isAdmin(ctx);
      const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
      // Non-admin : coordonnées du compte par défaut.
      const input = admin ? body : { userName: user.fullName, userPhone: user.phone, userEmail: user.email || undefined, ...stripEmpty(body) };
      const parsed = parse(quoteSubmitSchema, input);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const quotes = ctx.db.quotes as QuoteDTO[];

      // Propriétaire : la session (jamais l'userId envoyé) ; admin → client correspondant au téléphone.
      let owner: { id: string; region?: string } = { id: user.id, region: user.region };
      if (admin) {
        const digits = cleanPhone(v.userPhone);
        const match = ctx.db.users.find((u) => u.cleanPhone === digits);
        owner = match ? { id: match.id, region: match.region } : { id: `ext-${digits}` };
      }

      // Idempotence : même demande reçue il y a moins de 10 min → on renvoie la première.
      const dup = quotes.find(
        (q) => q.userId === owner.id && q.serviceTitle === v.serviceTitle && q.description === v.description && Date.now() - Date.parse(q.createdAt) < DUPLICATE_WINDOW_MS
      );
      if (dup) return ok({ quoteId: dup.id, quote: dup, duplicate: true, referrerAccepted: Boolean(dup.referrerCode) });

      let referrerCode: string | undefined;
      let referrerName: string | undefined;
      if (v.referrerCode) {
        const amb = activeAmbassador(ctx.db, v.referrerCode);
        if (amb && amb.userId !== owner.id) {
          referrerCode = amb.ambassadorCode || amb.id;
          referrerName = amb.fullName;
        }
      }

      const now = new Date().toISOString();
      const quote: QuoteDTO = {
        id: nextNumber("DEV", quotes.map((q) => q.id)),
        userId: owner.id,
        userName: v.userName,
        userPhone: v.userPhone,
        userEmail: v.userEmail,
        userRegion: owner.region || v.region,
        pole: v.pole,
        serviceTitle: v.serviceTitle,
        projectType: v.projectType,
        description: v.description,
        region: v.region,
        budgetFCFA: v.budgetFCFA,
        options: v.options,
        timeframe: v.timeframe,
        status: "EN_ATTENTE",
        ...(referrerCode ? { referrerCode, referrerName } : {}),
        createdAt: now,
        updatedAt: now,
      };
      quotes.unshift(quote);
      audit(user.id, "QUOTE_SUBMITTED", quote.id, referrerCode ? `parrain ${referrerCode}` : undefined);
      commit();
      return ok({ quoteId: quote.id, quote, referrerAccepted: Boolean(referrerCode) }, 201);
    },
  },
  {
    method: "GET",
    path: "/api/quotes",
    auth: "user",
    handler: (ctx) => {
      const status = ctx.query.get("status");
      const quotes = (ctx.db.quotes as QuoteDTO[])
        .filter((q) => isAdmin(ctx) || q.userId === ctx.user!.id)
        .filter((q) => !status || q.status === status)
        .slice()
        .sort(byNewest);
      return ok({ quotes, count: quotes.length });
    },
  },
  {
    method: "GET",
    path: "/api/db/quotes",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const quotes = (ctx.db.quotes as QuoteDTO[]).slice().sort(byNewest);
      return ok({ quotes, count: quotes.length });
    },
  },
  {
    method: "PUT",
    path: "/api/quotes/:id/proposal",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      const refusedProposal = checkProposal(quote.status as QuoteStatus);
      if (refusedProposal) return fail(409, refusedProposal);
      const parsed = parse(quoteProposalSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const now = new Date().toISOString();
      Object.assign(quote, {
        proposalAmountFCFA: v.proposalAmountFCFA,
        items: v.items.map((it) => ({ description: it.description ?? "", quantity: it.quantity, unitPriceFCFA: it.unitPriceFCFA, totalFCFA: it.quantity * it.unitPriceFCFA || it.totalFCFA })),
        adminNotes: v.adminNotes,
        validUntil: v.validUntil,
        assignedExpertName: v.assignedExpertName,
        assignedExpertPhone: v.assignedExpertPhone,
        status: "PROPOSITION_ENVOYEE",
        clientDecision: "PENDING",
        clientNotes: undefined,
        decidedAt: undefined,
        publishedAt: now,
        updatedAt: now,
      } satisfies Partial<QuoteDTO>);
      audit(ctx.user!.id, "QUOTE_PROPOSAL_PUBLISHED", quote.id, `${v.proposalAmountFCFA} FCFA`);
      commit();
      return ok({ quote });
    },
  },
  {
    method: "PUT",
    path: "/api/quotes/:id/decision",
    auth: "user",
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      if (!isAdmin(ctx) && quote.userId !== ctx.user!.id) return fail(403, "Ce devis ne vous appartient pas.");
      const parsed = parse(quoteDecisionSchema, ctx.body);
      if (parsed.error) return parsed.error;
      // Règle du domaine Devis : décision unique, sur une proposition chiffrée encore valable.
      const refusedDecision = checkClientDecision(quote.status as QuoteStatus, quote.validUntil);
      if (refusedDecision) return fail(409, refusedDecision);
      const accepted = parsed.data.decision === "ACCEPTE";
      const now = new Date().toISOString();
      Object.assign(quote, {
        status: accepted ? "VALIDE" : "REFUSE",
        clientDecision: accepted ? "ACCEPTED" : "REJECTED",
        clientNotes: parsed.data.notes,
        decidedAt: now,
        updatedAt: now,
      } satisfies Partial<QuoteDTO>);
      audit(ctx.user!.id, accepted ? "QUOTE_ACCEPTED" : "QUOTE_REFUSED", quote.id, isAdmin(ctx) && quote.userId !== ctx.user!.id ? "saisi par l'admin" : undefined);
      commit();
      return ok({ quote });
    },
  },
  {
    method: "DELETE",
    path: "/api/quotes/:id",
    auth: "user",
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      if (!isAdmin(ctx)) {
        if (quote.userId !== ctx.user!.id) return fail(403, "Ce devis ne vous appartient pas.");
        const refusedCancel = checkClientCancellation(quote.status as QuoteStatus);
        if (refusedCancel) return fail(409, refusedCancel);
      }
      ctx.db.quotes = ctx.db.quotes.filter((q) => q.id !== quote.id);
      audit(ctx.user!.id, "QUOTE_DELETED", quote.id);
      commit();
      return ok({ deleted: quote.id });
    },
  },

  /* ================= Tickets ================= */
  {
    method: "GET",
    path: "/api/tickets",
    auth: "user",
    handler: (ctx) => {
      const tickets = (ctx.db.tickets as SupportTicketDTO[]).filter((t) => isAdmin(ctx) || t.userId === ctx.user!.id).slice().sort(byNewest);
      return ok({ tickets, count: tickets.length });
    },
  },
  {
    method: "POST",
    path: "/api/tickets",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(ticketCreateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const user = ctx.user!;
      const now = new Date().toISOString();
      const ticket: SupportTicketDTO = {
        id: nextNumber("TCK", ctx.db.tickets.map((t) => t.id)),
        userId: user.id,
        userName: user.fullName,
        userPhone: user.phone,
        subject: v.subject,
        category: v.category,
        pole: (v.category && POLE_SET.has(v.category) ? v.category : "SOLUTIONS_NUMERIQUES") as PoleType,
        priority: v.priority || "Moyenne",
        status: "OUVERT",
        messages: [{ sender: user.fullName, text: v.description, timestamp: now }],
        createdAt: now,
        updatedAt: now,
      };
      ctx.db.tickets.unshift(ticket);
      audit(user.id, "TICKET_CREATED", ticket.id);
      commit();
      return ok({ ticket }, 201);
    },
  },
  {
    method: "POST",
    path: "/api/tickets/:id/messages",
    auth: "user",
    handler: (ctx) => {
      const ticket = ctx.db.tickets.find((t) => t.id === ctx.params.id) as SupportTicketDTO | undefined;
      if (!ticket) return fail(404, "Ticket introuvable.");
      if (!isAdmin(ctx) && ticket.userId !== ctx.user!.id) return fail(403, "Ce ticket ne vous appartient pas.");
      if (ticket.status === "RESOLU") return fail(409, "Ce ticket est résolu. Ouvrez une nouvelle demande si besoin.");
      const parsed = parse(ticketMessageSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const now = new Date().toISOString();
      const sender = isAdmin(ctx) && ticket.userId !== ctx.user!.id ? "Support SEN AURA TECH" : ctx.user!.fullName;
      ticket.messages.push({ sender, text: parsed.data.text, timestamp: now });
      if (sender === "Support SEN AURA TECH") ticket.status = "EN_COURS";
      ticket.updatedAt = now;
      commit();
      return ok({ ticket });
    },
  },
  {
    method: "PUT",
    path: "/api/tickets/:id/status",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const ticket = ctx.db.tickets.find((t) => t.id === ctx.params.id) as SupportTicketDTO | undefined;
      if (!ticket) return fail(404, "Ticket introuvable.");
      const parsed = parse(ticketStatusSchema, ctx.body);
      if (parsed.error) return parsed.error;
      ticket.status = parsed.data.status as TicketDTO["status"];
      ticket.updatedAt = new Date().toISOString();
      audit(ctx.user!.id, "TICKET_STATUS", ticket.id, `${ticket.id} · ${({ OUVERT: "Ouvert", EN_COURS: "En cours", RESOLU: "Résolu" } as Record<string, string>)[ticket.status] ?? ticket.status}`);
      commit();
      return ok({ ticket });
    },
  },

  /* ================= Communauté ================= */
  {
    method: "POST",
    path: "/api/community/cv-submission",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(cvSubmissionSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const d = domainA(ctx.db);
      const now = new Date().toISOString();
      const cvUrl = v.cvUrl && v.cvUrl.length <= 2048 ? v.cvUrl : v.cvUrl ? "(fichier local — mode démo)" : undefined;
      const existing = d.cvSubmissions.find((c) => c.email === v.email);
      if (existing) {
        Object.assign(existing, { ...v, cvUrl: cvUrl ?? existing.cvUrl, userId: ctx.user?.id ?? existing.userId, updatedAt: now });
        commit();
        return ok({ submissionId: existing.id, updated: true });
      }
      const row = { id: nextNumber("CV", d.cvSubmissions.map((c) => c.id)), ...v, cvUrl, userId: ctx.user?.id, createdAt: now } as CvSubmission;
      d.cvSubmissions.unshift(row);
      commit();
      return ok({ submissionId: row.id }, 201);
    },
  },

  /* ================= Partenaires ================= */
  {
    method: "POST",
    path: "/api/partners/apply",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(partnerApplySchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const digits = cleanPhone(v.phone);
      const clash = ctx.db.partners.find(
        (p) => p.status !== "REFUSE" && (cleanPhone(p.phone) === digits || p.email.toLowerCase() === v.email)
      );
      if (clash) {
        return fail(409, clash.status === "VALIDE" ? "Un partenariat actif existe déjà pour ce téléphone ou cet e-mail." : "Une candidature est déjà en cours d'étude pour ce téléphone ou cet e-mail.");
      }
      const partner: MockPartner & { motivation?: string } = {
        id: nextNumber("PART", ctx.db.partners.map((p) => p.id)),
        userId: ctx.user?.id,
        companyName: v.company || v.name,
        contactName: v.name,
        phone: v.phone,
        email: v.email,
        sector: v.domain,
        city: v.city,
        partnershipType: v.domain,
        status: "EN_ATTENTE",
        motivation: v.motivation,
        createdAt: new Date().toISOString(),
      };
      ctx.db.partners.unshift(partner);
      audit(ctx.user?.id || "public", "PARTNER_APPLIED", partner.id);
      commit();
      return ok({ partnerId: partner.id }, 201);
    },
  },
  {
    method: "GET",
    path: "/api/partners/me",
    auth: "user",
    handler: (ctx) => {
      const partner = partnerOf(ctx.db, ctx.user!);
      if (!partner) return fail(404, "Aucune fiche partenaire n'est liée à ce compte.");
      return ok({ partner: toPartnerDTO(partner) });
    },
  },
  {
    method: "GET",
    path: "/api/partners/projects",
    auth: "user",
    handler: (ctx) => {
      const { partnerId, error } = resolvePartner(ctx);
      if (error) return error;
      const projects: PartnerProjectDTO[] = ctx.db.partnerProjects.filter((p) => !partnerId ? isAdmin(ctx) : p.partnerId === partnerId).slice().sort(byNewest);
      return ok({ projects });
    },
  },
  {
    method: "GET",
    path: "/api/partners/stats",
    auth: "user",
    handler: (ctx) => {
      const { partnerId, error } = resolvePartner(ctx, { adminNeedsId: true });
      if (error) return error;
      return ok({ stats: partnerStats(domainA(ctx.db), partnerId!) });
    },
  },
  {
    method: "GET",
    path: "/api/partners/payouts",
    auth: "user",
    handler: (ctx) => {
      const { partnerId, error } = resolvePartner(ctx);
      if (error) return error;
      const d = domainA(ctx.db);
      const payouts = d.partnerPayouts.filter((p) => (!partnerId ? isAdmin(ctx) : p.partnerId === partnerId)).slice().sort(byNewest);
      return ok({ payouts });
    },
  },
  {
    method: "POST",
    path: "/api/partners/payouts/request",
    auth: "user",
    handler: (ctx) => {
      const partner = partnerOf(ctx.db, ctx.user!);
      if (!partner) return fail(404, "Aucune fiche partenaire n'est liée à ce compte.");
      if (partner.status !== "VALIDE") return fail(403, "Votre partenariat n'est pas encore validé.");
      const parsed = parse(partnerPayoutRequestSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = domainA(ctx.db);
      if (d.partnerPayouts.some((p) => p.partnerId === partner.id && p.status === "EN_ATTENTE")) {
        return fail(409, "Une demande de retrait est déjà en cours de traitement.");
      }
      const stats = partnerStats(d, partner.id);
      if (parsed.data.amountFCFA > stats.availableFCFA) {
        return fail(409, `Montant supérieur à votre solde disponible (${stats.availableFCFA.toLocaleString("fr-FR")} FCFA).`, {
          fieldErrors: { amountFCFA: "Montant supérieur au solde disponible." },
        });
      }
      const payout: PartnerPayoutDTO = {
        id: nextNumber("PPAY", d.partnerPayouts.map((p) => p.id)),
        partnerId: partner.id,
        amountFCFA: parsed.data.amountFCFA,
        method: parsed.data.method,
        phone: parsed.data.phone,
        status: "EN_ATTENTE",
        requestedAt: new Date().toISOString(),
      };
      d.partnerPayouts.unshift(payout);
      audit(ctx.user!.id, "PARTNER_PAYOUT_REQUESTED", payout.id, `${payout.amountFCFA} FCFA`);
      commit();
      return ok({ payout }, 201);
    },
  },
  {
    method: "GET",
    path: "/api/partners/verify/:partnerId",
    auth: "public",
    handler: (ctx) => {
      const notFound = fail(404, "Partenaire introuvable : aucun partenaire officiel SEN AURA TECH ne porte ce numéro.");
      const parsed = partnerVerifySchema.safeParse({ partnerId: ctx.params.partnerId || "" });
      if (!parsed.success) return notFound;
      const p = ctx.db.partners.find((x) => x.id.toUpperCase() === parsed.data.partnerId && (x.status === "VALIDE" || x.status === "SUSPENDU"));
      if (!p) return notFound;
      const partner: PartnerPublicCardDTO = {
        partnerId: p.id,
        companyName: p.companyName,
        contactName: p.contactName,
        sector: p.sector,
        city: p.city,
        partnershipType: p.partnershipType,
        active: p.status === "VALIDE",
        memberSince: p.validatedAt || p.createdAt || null,
      };
      return ok({ partner });
    },
  },
  {
    method: "GET",
    path: "/api/partners",
    auth: ["ADMIN"],
    handler: (ctx) => ok({ partners: ctx.db.partners.slice().sort(byNewest).map(toPartnerDTO) }),
  },
  {
    method: "PUT",
    path: "/api/partners/:id/status",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const partner = ctx.db.partners.find((p) => p.id === ctx.params.id);
      if (!partner) return fail(404, "Fiche partenaire introuvable.");
      const parsed = parse(partnerStatusSchema, ctx.body);
      if (parsed.error) return parsed.error;
      partner.status = parsed.data.status;
      if (partner.status === "VALIDE" && !partner.validatedAt) partner.validatedAt = new Date().toISOString();
      audit(ctx.user!.id, "PARTNER_STATUS", partner.id, partner.status);
      commit();
      return ok({ partner: toPartnerDTO(partner) });
    },
  },

  /* ================= Documents ================= */
  {
    method: "POST",
    path: "/api/invoices/generate",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(invoiceGenerateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const user = ctx.user!;
      const d = domainA(ctx.db);
      const admin = isAdmin(ctx);
      const items = v.items.map((it) => ({
        ...it,
        description: it.description ?? "",
        totalFCFA: it.quantity && it.unitPriceFCFA ? it.quantity * it.unitPriceFCFA : it.totalFCFA,
      }));
      const subtotal = items.reduce((s, it) => s + it.totalFCFA, 0);
      const vatRate = v.includeVAT ? 18 : 0;
      const vat = Math.round((subtotal * vatRate) / 100);
      const total = subtotal + vat;
      const invoiceNumber = nextNumber("FAC", d.invoices.map((i) => i.invoiceNumber));
      const invoice: StoredInvoice = {
        invoiceNumber,
        transactionRef: `TXN-${invoiceNumber.slice(4)}-${newId("R").slice(-4)}`,
        issueDate: new Date().toISOString(),
        paymentStatus: "EN_ATTENTE",
        documentType: v.documentType,
        // Informations du vendeur : réglages de l'admin (jamais de NINEA / RCCM d'exemple)
        sellerInfo: (() => {
          const site = (ctx.db.config?.site ?? {}) as { legal?: Record<string, string>; contacts?: Record<string, string>; branding?: Record<string, string> };
          return {
            companyName: [site.legal?.companyName || "SEN AURA TECH", site.legal?.legalForm].filter(Boolean).join(" "),
            tagline: site.branding?.tagline || "INNOVER • CONNECTER • TRANSFORMER",
            address: site.legal?.headOffice || site.contacts?.address || "",
            phone: site.contacts?.whatsapp || site.contacts?.phone || "+221 70 533 46 11",
            email: site.contacts?.email || "",
            website: "www.senauratech.com",
            ninea: site.legal?.ninea || "",
            rccm: site.legal?.rccm || "",
          };
        })(),
        // Non-admin : le client est toujours le compte connecté.
        clientInfo: {
          name: admin ? v.clientName || "Client" : user.fullName,
          phone: admin ? v.clientPhone || "" : user.phone,
          email: v.clientEmail || (admin ? undefined : user.email || undefined),
          address: v.clientAddress || (admin ? undefined : `${user.region}, Sénégal`),
        },
        items,
        subtotalFCFA: subtotal,
        vatRate,
        vatFCFA: vat,
        totalFCFA: total,
        totalEUR: Math.round((total / 655.957) * 100) / 100,
        totalUSD: Math.round((total / 600) * 100) / 100,
        paymentMethod: v.paymentMethod || "WAVE",
        notes: "Document généré en mode démo : non valable comme facture fiscale.",
        verificationUrl: `https://www.senauratech.com/verify-invoice?ref=${encodeURIComponent(invoiceNumber)}`,
        ownerId: user.id,
        sourceId: v.sourceId,
        createdAt: new Date().toISOString(),
      };
      d.invoices.unshift(invoice);
      if (d.invoices.length > 200) d.invoices.length = 200;
      audit(user.id, "INVOICE_GENERATED", invoiceNumber);
      commit();
      const { ownerId: _o, sourceId: _s, createdAt: _c, ...dto } = invoice;
      return ok({ invoice: dto }, 201);
    },
  },
  {
    method: "POST",
    path: "/api/documents/archive",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(documentArchiveSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const d = domainA(ctx.db);
      const row: ArchivedDocument = {
        id: newId("ARC"),
        ownerId: ctx.user!.id,
        documentType: v.documentType,
        documentId: v.documentId,
        url: v.url.length <= 2048 ? v.url : "(PDF local — mode démo)",
        publicId: v.publicId,
        createdAt: new Date().toISOString(),
      };
      d.documentArchive.unshift(row);
      if (d.documentArchive.length > 200) d.documentArchive.length = 200;
      commit();
      return ok({ archiveId: row.id }, 201);
    },
  },

  /* ================= Notifications ================= */
  {
    method: "POST",
    path: "/api/email/send",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(emailSendSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const user = ctx.user!;
      if (!isAdmin(ctx) && (!user.email || user.email.toLowerCase() !== v.to)) {
        return fail(403, "Vous ne pouvez envoyer un document qu'à l'adresse e-mail de votre compte.");
      }
      const d = domainA(ctx.db);
      const recent = d.outbox.filter((m) => m.senderId === user.id && m.channel === "EMAIL" && Date.now() - Date.parse(m.createdAt) < 10 * 60_000);
      if (!isAdmin(ctx) && recent.length >= 10) return fail(429, "Trop d'envois récents : réessayez dans quelques minutes.");
      const msg: OutboxMessage = { id: newId("MAIL"), channel: "EMAIL", senderId: user.id, to: v.to, subject: v.subject, body: v.body.slice(0, 2000), status: "EN_FILE", createdAt: new Date().toISOString() };
      d.outbox.unshift(msg);
      if (d.outbox.length > 200) d.outbox.length = 200;
      commit();
      return ok({ messageId: msg.id, queued: true, message: `E-mail mis en file d'attente pour ${v.to} (mode démo : aucun envoi réel).` }, 202);
    },
  },
  {
    method: "POST",
    path: "/api/whatsapp/send-template",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const parsed = parse(whatsappTemplateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = domainA(ctx.db);
      const msg: OutboxMessage = { id: newId("WA"), channel: "WHATSAPP", senderId: ctx.user!.id, to: parsed.data.phone, templateName: parsed.data.templateName, status: "EN_FILE", createdAt: new Date().toISOString() };
      d.outbox.unshift(msg);
      if (d.outbox.length > 200) d.outbox.length = 200;
      commit();
      return ok({ messageId: msg.id, queued: true, message: "Message WhatsApp mis en file d'attente (mode démo : aucun envoi réel)." }, 202);
    },
  },
  {
    method: "POST",
    path: "/api/notifications/pro-receipt",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(proReceiptSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = domainA(ctx.db);
      const to = parsed.data.phone;
      if (d.outbox.some((m) => m.channel === "PRO_RECEIPT" && m.to === to && Date.now() - Date.parse(m.createdAt) < 3_600_000)) {
        return ok({ queued: false, duplicate: true });
      }
      d.outbox.unshift({ id: newId("RCPT"), channel: "PRO_RECEIPT", senderId: ctx.user?.id || null, to, templateName: `ACCUSE_${parsed.data.role}`, status: "EN_FILE", createdAt: new Date().toISOString() });
      commit();
      return ok({ queued: true }, 202);
    },
  },

  /* ================= IA ================= */
  {
    method: "POST",
    path: "/api/ai/chat",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(aiChatSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const key = ctx.session?.sub || "anonyme";
      const now = Date.now();
      const hits = (aiHits.get(key) || []).filter((t) => now - t < 10 * 60_000);
      if (hits.length >= 20) return fail(429, "Vous avez posé beaucoup de questions : réessayez dans quelques minutes.");
      hits.push(now);
      aiHits.set(key, hits);
      return ok({ ...demoAiAnswer(parsed.data.message) });
    },
  },
];

/** Retire les champs vides pour que les valeurs du compte s'appliquent. */
function stripEmpty(body: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(body)) if (val !== "" && val !== null && val !== undefined) out[k] = val;
  return out;
}
