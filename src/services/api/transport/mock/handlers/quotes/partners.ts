/** Communauté (CV) et partenaires : candidature, espace, retraits, vérification, administration. */
import {
  cvSubmissionSchema,
  partnerApplySchema,
  partnerPayoutRequestSchema,
  partnerStatusSchema,
  type PartnerPublicCardDTO,
  partnerVerifySchema,
  type PartnerPayoutDTO,
  type PartnerProjectDTO,
} from "../../../../contract/domains/quotes";
import { audit, cleanPhone, commit, type MockPartner } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  type CvSubmission,
  byNewest,
  domainA,
  isAdmin,
  nextNumber,
  parse,
  partnerOf,
  partnerStats,
  resolvePartner,
  toPartnerDTO,
} from "./shared";
import { checkPartnerTransition } from "@/domains/partenaires";

export const partnersRoutes: MockRoute[] = [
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
        Object.assign(existing, {
          ...v,
          cvUrl: cvUrl ?? existing.cvUrl,
          userId: ctx.user?.id ?? existing.userId,
          updatedAt: now,
        });
        commit();
        return ok({ submissionId: existing.id, updated: true });
      }
      const row = {
        id: nextNumber(
          "CV",
          d.cvSubmissions.map((c) => c.id),
        ),
        ...v,
        cvUrl,
        userId: ctx.user?.id,
        createdAt: now,
      } as CvSubmission;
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
        (p) => p.status !== "REFUSE" && (cleanPhone(p.phone) === digits || p.email.toLowerCase() === v.email),
      );
      if (clash) {
        return fail(
          409,
          clash.status === "VALIDE"
            ? "Un partenariat actif existe déjà pour ce téléphone ou cet e-mail."
            : "Une candidature est déjà en cours d'étude pour ce téléphone ou cet e-mail.",
        );
      }
      const partner: MockPartner & { motivation?: string } = {
        id: nextNumber(
          "PART",
          ctx.db.partners.map((p) => p.id),
        ),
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
      const projects: PartnerProjectDTO[] = ctx.db.partnerProjects
        .filter((p) => (!partnerId ? isAdmin(ctx) : p.partnerId === partnerId))
        .slice()
        .sort(byNewest);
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
      const payouts = d.partnerPayouts
        .filter((p) => (!partnerId ? isAdmin(ctx) : p.partnerId === partnerId))
        .slice()
        .sort(byNewest);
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
        return fail(
          409,
          `Montant supérieur à votre solde disponible (${stats.availableFCFA.toLocaleString("fr-FR")} FCFA).`,
          {
            fieldErrors: { amountFCFA: "Montant supérieur au solde disponible." },
          },
        );
      }
      const payout: PartnerPayoutDTO = {
        id: nextNumber(
          "PPAY",
          d.partnerPayouts.map((p) => p.id),
        ),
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
      const notFound = fail(
        404,
        "Partenaire introuvable : aucun partenaire officiel SEN AURA TECH ne porte ce numéro.",
      );
      const parsed = partnerVerifySchema.safeParse({ partnerId: ctx.params.partnerId || "" });
      if (!parsed.success) return notFound;
      const p = ctx.db.partners.find(
        (x) => x.id.toUpperCase() === parsed.data.partnerId && (x.status === "VALIDE" || x.status === "SUSPENDU"),
      );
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
      // Compte supprimé : fiche anonymisée, gardée pour ses projets et son argent, plus aucun changement.
      const parsed = parse(partnerStatusSchema, ctx.body);
      if (parsed.error) return parsed.error;
      // Cycle de la fiche (REFUSE final, SUSPENDU seulement depuis VALIDE) ; fiche anonymisée figée.
      const refused = checkPartnerTransition(partner, parsed.data.status);
      if (refused) return fail(409, refused);
      if (partner.status === parsed.data.status) return ok({ partner: toPartnerDTO(partner) });
      partner.status = parsed.data.status;
      if (partner.status === "VALIDE" && !partner.validatedAt) partner.validatedAt = new Date().toISOString();
      audit(ctx.user!.id, "PARTNER_STATUS", partner.id, partner.status);
      commit();
      return ok({ partner: toPartnerDTO(partner) });
    },
  },
];
