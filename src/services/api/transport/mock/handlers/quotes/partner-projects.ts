/**
 * Administration : projets apportés par les partenaires (création, avancement EN_COURS → LIVRE → PAYE, ou ANNULE).
 * Règles et messages : api/contracts/v1/partenaires.yaml (`nouveau.partenaires.projets.*`).
 * PAYE rend la commission acquise : elle compte dans le solde disponible (partnerStats).
 */
import { PARTNER_PROJECT_TRANSITION_REFUSED, partnerProjectLifecycle } from "@/domains/partenaires";
import { partnerProjectCreateSchema, partnerProjectStatusSchema } from "../../../../contract/domains/partenaires-v1";
import type { PartnerProjectDTO } from "../../../../contract/domains/quotes/dtos";
import { audit, commit, type MockPartnerProject } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { currentPartnerCommission } from "../baremes/state";
import { nextNumber, parse } from "./shared";

/** ProjetPartenaireDto : le devis d'origine et la date d'annulation restent internes. */
export function partnerProjectView(p: MockPartnerProject): PartnerProjectDTO {
  const { devisId: _d, cancelledAt: _c, ...dto } = p;
  return dto;
}

export const partnerProjectRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/partenaires/admin/projets",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const parsed = parse(partnerProjectCreateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const partner = ctx.db.partners.find((p) => p.id === v.partnerId);
      if (!partner) return fail(404, "Fiche partenaire introuvable.");
      if (partner.status !== "VALIDE")
        return fail(409, "Ce partenaire n'est pas validé : impossible de lui rattacher un projet.");
      const project: MockPartnerProject = {
        id: nextNumber(
          "PPRJ",
          ctx.db.partnerProjects.map((p) => p.id),
        ),
        partnerId: partner.id,
        title: v.title,
        clientName: v.clientName,
        amountFCFA: v.amountFCFA,
        // Absente : montant × taux du barème partenaire en vigueur, figé dans le projet.
        commissionFCFA: v.commissionFCFA ?? currentPartnerCommission(ctx.db, v.amountFCFA).amount,
        status: "EN_COURS",
        createdAt: new Date().toISOString(),
      };
      ctx.db.partnerProjects.unshift(project);
      audit(ctx.user!.id, "PARTNER_PROJECT_CREATED", project.id, `${partner.id} · ${project.amountFCFA} FCFA`);
      commit();
      return ok({ project: partnerProjectView(project) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/v1/partenaires/admin/projets/:id/statut",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const project = ctx.db.partnerProjects.find((p) => p.id === ctx.params.id);
      if (!project) return fail(404, "Projet introuvable.");
      const parsed = parse(partnerProjectStatusSchema, ctx.body);
      if (parsed.error) return parsed.error;
      if (!partnerProjectLifecycle.can(project.status, parsed.data.status))
        return fail(409, PARTNER_PROJECT_TRANSITION_REFUSED);
      project.status = parsed.data.status;
      if (project.status === "ANNULE") project.cancelledAt = new Date().toISOString();
      audit(ctx.user!.id, "PARTNER_PROJECT_STATUS", project.id, project.status);
      commit();
      return ok({ project: partnerProjectView(project) });
    },
  },
];
