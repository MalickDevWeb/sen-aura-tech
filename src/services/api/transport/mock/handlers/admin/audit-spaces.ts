/**
 * Journal d'audit et « voir comme » (parcourir les espaces en lecture seule).
 * « Voir comme » : démarrer pose le cookie `sat_consultation` (15 min) sans toucher au `sat_session` de l'admin ;
 * terminer efface `sat_consultation`. Aucune réponse ne contient de jeton.
 */
import { auditQuerySchema, type AuditEntryDTO, type SpaceEntryDTO } from "../../../../contract/domains/admin";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { closeConsultation, openConsultation } from "../../session";
import { toAccount } from "../shared";
import { ADMIN, SPACES, parse, pathId, spaceCandidates, withSeed } from "./shared";

export const auditSpaceRoutes: MockRoute[] = [
  /* ---------------- Journal d'audit ---------------- */
  {
    method: "GET",
    path: "/api/admin/audit-log",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(auditQuerySchema, {
        limit: ctx.query.get("limit") ?? undefined,
        action: ctx.query.get("action") ?? undefined,
        actorId: ctx.query.get("actorId") ?? undefined,
      });
      if ("error" in parsed) return parsed.error;
      const limit = parsed.data.limit ?? 100;
      const nameOf = (id?: string) => (id ? (ctx.db.users.find((u) => u.id === id)?.fullName ?? null) : null);
      const entries: AuditEntryDTO[] = ctx.db.auditLog
        .filter((e) => !parsed.data.action || e.action === parsed.data.action)
        .filter((e) => !parsed.data.actorId || e.actorId === parsed.data.actorId)
        .slice()
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, limit)
        .map((e) => ({ ...e, actorName: nameOf(e.actorId), targetName: nameOf(e.targetId) }));
      return ok({ entries });
    }),
  },

  /* ---------------- Parcourir les espaces / Voir comme ---------------- */
  {
    method: "GET",
    path: "/api/admin/spaces",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const spaces: SpaceEntryDTO[] = SPACES.map((s) => ({ ...s, candidates: spaceCandidates(ctx.db, s.type) }));
      return ok({ spaces });
    }),
  },
  {
    // Déclarée AVANT « /view-as/:userId » pour que « stop » ne soit pas pris pour un identifiant.
    method: "POST",
    path: "/api/admin/view-as/stop",
    auth: "user",
    allowReadOnly: true,
    handler: withSeed((ctx) => {
      const session = ctx.session!;
      if (!session.readOnly || !session.impersonatedBy) return fail(400, "Aucune consultation en cours.");
      const admin = ctx.db.users.find((u) => u.id === session.impersonatedBy);
      if (!admin || admin.role !== "ADMIN" || admin.status !== "ACTIVE")
        return fail(403, "Session administrateur d'origine invalide.");
      closeConsultation(); // sat_session de l'admin inchangé
      audit(admin.id, "VIEW_AS_STOP", session.sub);
      commit();
      return ok({ account: toAccount(admin) });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/view-as/:userId",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const admin = ctx.user!;
      if (ctx.session?.role !== "ADMIN") return fail(403, "Accès réservé aux administrateurs.");
      const id = pathId(ctx, "userId");
      const target = id ? ctx.db.users.find((u) => u.id === id) : undefined;
      if (!target) return fail(404, "Compte introuvable.");
      if (target.id === admin.id) return fail(400, "Vous êtes déjà connecté à votre propre espace.");
      if (target.role === "ADMIN")
        return fail(403, "La consultation de l'espace d'un autre administrateur n'est pas autorisée.");
      if (target.status !== "ACTIVE")
        return fail(409, "Ce compte est suspendu : son espace ne peut pas être consulté.");
      const consultation = openConsultation(admin, target);
      audit(admin.id, "VIEW_AS_START", target.id, target.role);
      commit();
      return ok({
        account: toAccount(target),
        activeProfile: consultation.activeProfile,
        readOnly: true,
        impersonatedBy: admin.id,
        expiresAt: new Date(consultation.exp * 1000).toISOString(),
      });
    }),
  },
];
