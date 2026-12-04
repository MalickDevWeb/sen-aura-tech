/** Prestataire pro : demandes disponibles et interventions. */
import { checkMissionStep, type MissionStatus } from "@/domains/prestations";
import { proMissionStatusSchema } from "../../../../contract/domains/workspace";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  PRO,
  byDateDesc,
  guardActivePro,
  isAdmin,
  missionStatus,
  missionsOf,
  parseBody,
  providerOfUser,
  providersOf,
  toMissionDTO,
  visibleMissions,
  withSeed,
} from "./shared";
import { FICHE_INACTIVE_CODE, FICHE_INACTIVE_MESSAGE, ficheInactive } from "./fiche-active";

export const proMissionRoutes: MockRoute[] = [
  /* ---------- Missions ---------- */
  {
    method: "GET",
    path: "/api/pro/missions",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const admin = isAdmin(ctx);
      const missions = visibleMissions(ctx.db, ctx.user!, admin)
        .map((m) => toMissionDTO(ctx.db, m, ctx.user!.id, admin))
        .sort(byDateDesc);
      return ok({ missions });
    }),
  },
  {
    method: "POST",
    path: "/api/pro/missions/:id/accept",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const m = missionsOf(ctx.db).find((x) => x.id === ctx.params.id);
      if (!m) return fail(404, "Mission introuvable.");
      const me = ctx.user!;
      const provider = providerOfUser(ctx.db, me.id);
      if (!provider) return fail(403, "Complétez d'abord votre fiche prestataire pour accepter des missions.");
      if (!isAdmin(ctx) && ficheInactive(ctx.db, me.id))
        return fail(403, FICHE_INACTIVE_MESSAGE, { code: FICHE_INACTIVE_CODE });
      if (m.status !== "NOUVELLE") {
        return fail(
          409,
          m.proUserId === me.id
            ? "Vous avez déjà accepté cette mission."
            : "Cette mission n'est plus disponible (déjà attribuée ou close).",
        );
      }
      if (m.proUserId && m.proUserId !== me.id) return fail(403, "Cette demande est adressée à un autre prestataire.");
      if (!m.proUserId && m.category !== provider.category)
        return fail(403, `Mission hors de votre spécialité (${m.category}).`);
      m.proId = provider.id;
      m.proUserId = me.id;
      m.status = "ACCEPTEE";
      m.step = undefined;
      m.acceptedAt = new Date().toISOString();
      audit(me.id, "PRO_MISSION_ACCEPT", m.id);
      commit();
      return ok({ mission: toMissionDTO(ctx.db, m, me.id, false) });
    }),
  },
  {
    method: "PUT",
    path: "/api/pro/missions/:id/status",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const m = missionsOf(ctx.db).find((x) => x.id === ctx.params.id);
      if (!m) return fail(404, "Mission introuvable.");
      const me = ctx.user!;
      if (m.proUserId !== me.id && !isAdmin(ctx))
        return fail(403, "Seul le prestataire assigné peut faire avancer cette mission.");
      const parsed = parseBody(proMissionStatusSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const { status: next, technicianReport, completionPhoto } = parsed.data;
      const current = missionStatus(m);
      // Règle du domaine Prestations : une étape à la fois, dans l'ordre, jamais sur une mission close.
      const refused = checkMissionStep(current as MissionStatus, next as MissionStatus);
      if (refused) return fail(409, refused);
      if (next === "TERMINEE") {
        m.status = "TERMINEE";
        m.step = undefined;
        m.completedAt = new Date().toISOString();
        if (technicianReport) m.technicianReport = technicianReport;
        if (completionPhoto) m.completionPhoto = completionPhoto;
        const provider = m.proId ? providersOf(ctx.db).find((p) => p.id === m.proId) : undefined;
        if (provider) provider.completedJobs = (Number(provider.completedJobs) || 0) + 1;
      } else {
        m.status = "EN_COURS";
        m.step = next;
      }
      audit(me.id, "PRO_MISSION_STATUS", m.id, next);
      commit();
      return ok({ mission: toMissionDTO(ctx.db, m, m.proUserId, isAdmin(ctx)) });
    }),
  },
];
