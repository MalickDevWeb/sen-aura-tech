/** Prospects : enregistrement, protection, étapes, signature. */
import type { AmbassadorCommissionDTO, AmbassadorProspectDTO } from "../../../../contract/types";
import {
  ADMIN_ONLY_PROSPECT_STATUSES,
  adminProspectCreateSchema,
  prospectCreateSchema,
  prospectStatusSchema,
  prospectUpdateSchema,
} from "../../../../contract/domains/ambassadors.schemas";
import { validate } from "@/shared/validation";
import {
  checkProspectStatusChange,
  commissionAmount,
  commissionStatusAfter,
  type CommissionStatus,
  type ProspectStatus,
} from "@/domains/ambassadeurs";
import { audit, commit, newId } from "../../db";
import { currentCommissionScale } from "../baremes/state";
import { fail, ok, type MockRoute } from "../../router";
import {
  type Application,
  FORBIDDEN_PROSPECT,
  apps,
  byDateDesc,
  invalid,
  normName,
  normPhone,
  ownsProspect,
  scoped,
  withSeed,
} from "./shared";

export const prospectRoutes: MockRoute[] = [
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
      if (!scope.admin && code !== scope.code)
        return fail(403, "Accès refusé : vous ne pouvez consulter que les prospects de votre matricule.");
      const list = ctx.db.prospects.filter((p) =>
        scope.admin ? p.ambassadorCode === code || p.ambassadorId === code : ownsProspect(scope, p),
      );
      return ok({ prospects: [...list].sort(byDateDesc) });
    }),
  },
  {
    method: "POST",
    path: "/api/ambassadors/prospects",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const res = scope.admin
        ? validate(adminProspectCreateSchema, ctx.body)
        : validate(prospectCreateSchema, ctx.body);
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
      const existing = ctx.db.prospects.find(
        (p) => normPhone(p.phone) === phone9 || normName(p.companyName) === company,
      );
      if (existing) {
        const mine = existing.ambassadorCode === code;
        return fail(409, "Ce prospect est déjà enregistré dans le réseau.", {
          conflict: true,
          existingProspectCode: existing.id,
          registeredAt: existing.createdAt,
          registeredByAmbassador: mine
            ? "Vous-même"
            : scope.admin
              ? `${existing.ambassadorName || existing.ambassadorCode} (${existing.ambassadorCode})`
              : "Un autre ambassadeur du réseau",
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
      return ok({
        prospect,
        message: `Prospect « ${prospect.companyName} » enregistré sous ${prospect.id} et protégé au matricule ${code}.`,
      });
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
        if (!scope.admin)
          return fail(
            403,
            "Le nom de l'entreprise d'un prospect déclaré ne peut être corrigé que par l'équipe SEN AURA TECH.",
            { fieldErrors: { companyName: "Modification réservée à l'équipe." } },
          );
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
      if (
        (ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(p.status) ||
        ctx.db.commissions.some((c) => c.prospectId === p.id && c.status !== "ANNULEE")
      ) {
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
      let commission: AmbassadorCommissionDTO | undefined = ctx.db.commissions.find(
        (c) => c.prospectId === p.id && c.status !== "ANNULEE",
      );
      // Commission acquise : son montant et son taux ne changent plus (correction par le journal des gains).
      const adjusts = signedAmountFCFA !== undefined || commissionRatePercent !== undefined;
      if (adjusts && commission?.status === "COMMISSION_VALIDEE")
        return fail(
          409,
          "Cette commission est déjà acquise : son montant ne peut plus être modifié (passez par une correction du journal des gains).",
        );
      if (status === "PROJET_SIGNE" || status === "PAYE") {
        const ambassador = apps(ctx.db).find((a) => a.ambassadorCode === p.ambassadorCode);
        const amount = signedAmountFCFA ?? commission?.projectAmountFCFA ?? p.estimatedBudgetFCFA;
        // Vérifié AVANT toute modification : rien n'est enregistré si le montant manque.
        if (!amount || amount <= 0) return invalid({ signedAmountFCFA: "Indiquez le montant du contrat signé." });
        const rate =
          commissionRatePercent ??
          commission?.commissionRatePercent ??
          ambassador?.commissionRatePercent ??
          currentCommissionScale(ctx.db).rateFor(amount); // barème daté en vigueur, figé dans la commission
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
        } else if (adjusts) {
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
];
