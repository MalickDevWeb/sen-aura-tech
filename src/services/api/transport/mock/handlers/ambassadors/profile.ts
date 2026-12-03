/** Fiche de l'ambassadeur connecté et vérification publique de la carte. */
import type { AmbassadorMeDTO, AmbassadorPublicCardDTO } from "../../../../contract/domains/ambassadors";
import { matriculeSchema } from "../../../../contract/domains/ambassadors.schemas";
import { fail, ok, type MockRoute } from "../../router";
import { apps, callerApplication, initialsOf, withSeed } from "./shared";

export const profileRoutes: MockRoute[] = [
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
      const notFound = fail(
        404,
        "Ambassadeur introuvable : aucun ambassadeur officiel SEN AURA TECH ne porte ce matricule.",
      );
      if (!parsed.success) return notFound;
      const app = apps(ctx.db).find(
        (a) => (a.ambassadorCode || "").toUpperCase() === parsed.data && ["VALIDE", "SUSPENDU"].includes(a.status),
      );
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
];
