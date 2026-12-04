/**
 * Profils métier (admin) : liste, statut, suppression = archivage (machine à états du profil, api/specs/identite.yaml).
 * Un profil archivé ne se réactive plus par l'admin (409 ProfilArchive) : seul le titulaire le redemande.
 * Une suspension posée par l'admin n'est levée que par l'admin (un paiement d'abonnement ne la lève pas).
 */
import { adminProfileStatusSchema, PRO_ROLES, PROFILE_ARCHIVED } from "../../../../contract/domains/admin";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { ADMIN, activateProfileRow, approvePro, parse, pathId, toAdminProfile, toAdminUser, withSeed } from "./shared";
import { archiveProfile, findArchivedProfile } from "./profile-archive";

export const profileAdminRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/admin/profiles",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const rank = (s: string) => (s === "PENDING" ? 0 : s === "SUSPENDED" ? 1 : 2);
      const profiles = ctx.db.profiles
        .slice()
        .sort((a, b) => rank(a.status) - rank(b.status) || b.created_at.localeCompare(a.created_at))
        .map((p) => toAdminProfile(p, ctx.db));
      return ok({ profiles });
    }),
  },
  {
    method: "PUT",
    path: "/api/admin/profiles/:id/status",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const row = id ? ctx.db.profiles.find((p) => p.id === id) : undefined;
      // Profil archivé (supprimé par l'admin ou compte anonymisé) : seul le titulaire peut le redemander.
      if (!row)
        return id && findArchivedProfile(ctx.db, id) ? fail(409, PROFILE_ARCHIVED) : fail(404, "Profil introuvable.");
      const parsed = parse(adminProfileStatusSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const { status } = parsed.data;
      const user = ctx.db.users.find((u) => u.id === row.user_id);
      if (!user) return fail(404, "Titulaire du profil introuvable.");
      const isMainRole = (user.role as string) === row.profile_type;
      const latest = row.subscriptions[0];

      if (status === "ACTIVE") {
        activateProfileRow(ctx.db, user, row.profile_type, false);
        if (isMainRole && PRO_ROLES.includes(user.role)) approvePro(ctx.db, user, false);
      } else if (status === "SUSPENDED") {
        row.status = "SUSPENDED";
        if (latest) latest.status = "SUSPENDED";
        if (isMainRole && PRO_ROLES.includes(user.role)) {
          user.proApproved = false;
          user.proStatus = "SUSPENDU";
        }
      } else {
        row.status = "PENDING";
        if (latest) {
          latest.status = "PENDING_PAYMENT";
          latest.expires_at = null;
        }
        if (isMainRole && PRO_ROLES.includes(user.role)) {
          user.proApproved = false;
          user.proStatus = "EN_ATTENTE";
        }
      }
      audit(ctx.user!.id, "PROFILE_STATUS_CHANGED", user.id, `${row.profile_type} → ${status}`);
      commit();
      return ok({ profile: toAdminProfile(row, ctx.db), user: toAdminUser(user, ctx.db) });
    }),
  },
  {
    method: "DELETE",
    path: "/api/admin/profiles/:id",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const row = id ? ctx.db.profiles.find((p) => p.id === id) : undefined;
      if (!row) return fail(404, "Profil introuvable.");
      archiveProfile(ctx.db, row);
      audit(ctx.user!.id, "PROFILE_DELETED", row.user_id, row.profile_type);
      commit();
      return ok();
    }),
  },
];
