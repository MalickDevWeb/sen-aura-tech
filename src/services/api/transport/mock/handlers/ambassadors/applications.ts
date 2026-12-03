/** Candidatures au programme ambassadeur (dépôt public, validation par l'admin). */
import { ambassadorApplySchema, applicationDecisionSchema } from "../../../../contract/domains/ambassadors.schemas";
import { validate } from "@/shared/validation";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { REGISTRATIONS_CLOSED, registrationsOpen } from "../shared";
import { type Application, apps, byDateDesc, invalid, nextMatricule, normPhone, withSeed } from "./shared";

export const applicationRoutes: MockRoute[] = [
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
        (a) =>
          ["EN_ATTENTE", "VALIDE", "SUSPENDU", "COMPLEMENT_DEMANDE"].includes(a.status) &&
          (normPhone(a.phone) === phone9 || a.email.toLowerCase() === body.email),
      );
      if (existing) {
        return fail(
          409,
          existing.status === "VALIDE"
            ? "Ce téléphone ou cet email appartient déjà à un ambassadeur du réseau."
            : "Une candidature est déjà enregistrée pour ce téléphone ou cet email : elle est en cours d'étude.",
          {
            applicationStatus: existing.status,
          },
        );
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
          return fail(
            409,
            `Cet ambassadeur a déjà le matricule ${app.ambassadorCode} : un matricule attribué ne change pas.`,
            { fieldErrors: { ambassadorCode: "Matricule déjà attribué." } },
          );
        }
        if (apps(ctx.db).some((a) => a.id !== app.id && a.ambassadorCode === code)) {
          return fail(409, `Le matricule ${code} est déjà attribué à un autre ambassadeur.`, {
            fieldErrors: { ambassadorCode: "Matricule déjà attribué." },
          });
        }
        if (!app.userId) {
          const phone9 = normPhone(app.phone);
          const user =
            ctx.db.users.find((u) => u.cleanPhone === phone9) ||
            ctx.db.users.find((u) => u.email.toLowerCase() === app.email.toLowerCase());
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
      audit(
        ctx.user!.id,
        `ambassador.application.${body.status.toLowerCase()}`,
        app.id,
        app.ambassadorCode || app.fullName,
      );
      commit();
      const label: Record<string, string> = {
        VALIDE: "validée",
        REFUSE: "refusée",
        COMPLEMENT_DEMANDE: "complément demandé",
        SUSPENDU: "ambassadeur suspendu",
      };
      return ok({ application: app, message: `Candidature de ${app.fullName} : ${label[body.status]}.` });
    }),
  },
];
