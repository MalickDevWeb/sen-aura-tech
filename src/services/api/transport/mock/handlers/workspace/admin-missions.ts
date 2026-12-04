/**
 * Administration : publication d'une mission pour les prestataires (POST /api/v1/prestations/admin/missions) et
 * arrêt : annulation d'une mission pas encore partie (…/:id/annulation) ou interruption d'une mission déjà partie
 * qui ne sera pas terminée (…/:id/interruption).
 * Règles et messages : api/contracts/v1/prestations.yaml (`nouveau.prestations.admin.missions.*`).
 */
import { checkMissionCancel, checkMissionInterrupt, type MissionStatus } from "@/domains/prestations";
import { missionPublishSchema } from "../../../../contract/domains/prestations-v1";
import { cancelReasonSchema } from "../../../../contract/domains/cancel-reason";
import type { QuoteRequestDTO } from "../../../../contract/types";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { missionStatus, missionsOf, parseBody, providersOf, toMissionDTO, withSeed, type WsMission } from "./shared";

/** Devis accepté par le client (projection DevisAcceptes du futur service), hors devis archivés. */
const knownQuote = (quotes: QuoteRequestDTO[], id: string) =>
  (quotes as (QuoteRequestDTO & { archivedAt?: string })[]).find((q) => q.id === id && !q.archivedAt);
const isAccepted = (q: QuoteRequestDTO) => q.status === "VALIDE" || q.status === "ANNULE";

/** Arrêt d'une mission par l'admin (annulation ou interruption), motif obligatoire ; déjà ANNULEE : même réponse. */
function stopRoute(
  action: "annulation" | "interruption",
  check: (status: MissionStatus) => string | null,
  auditAction: string,
): MockRoute {
  return {
    method: "POST",
    path: `/api/v1/prestations/admin/missions/:id/${action}`,
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const mission = missionsOf(ctx.db).find((m) => m.id === ctx.params.id);
      if (!mission) return fail(404, "Mission introuvable.");
      const refused = check(missionStatus(mission) as MissionStatus);
      if (refused) return fail(409, refused);
      if (mission.status !== "ANNULEE") {
        const parsed = parseBody(cancelReasonSchema, ctx.body ?? {});
        if ("res" in parsed) return parsed.res;
        Object.assign(mission, {
          status: "ANNULEE",
          step: undefined,
          cancelledAt: new Date().toISOString(),
          cancelReason: parsed.data.reason,
          interrupted: action === "interruption" || undefined,
        } satisfies Partial<WsMission>);
        audit(ctx.user!.id, auditAction, mission.id, parsed.data.reason);
        commit();
      }
      return ok({ mission: toMissionDTO(ctx.db, mission, ctx.user!.id, true) });
    }),
  };
}

/** Champs repris du devis quand l'admin ne les a pas saisis. */
function fromQuote(q: QuoteRequestDTO): Record<string, string> {
  return {
    clientId: q.userId,
    clientName: q.userName,
    clientPhone: q.userPhone,
    title: q.serviceTitle,
    description: q.description,
    region: q.region,
    address: q.region,
  };
}

/** Corps sans les champs vides (ils laissent la place aux valeurs du devis). */
function filled(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object") return {};
  return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== "" && v !== null && v !== undefined));
}

export const adminMissionRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/prestations/admin/missions",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const body = filled(ctx.body);
      const devisId = typeof body.devisId === "string" ? body.devisId.trim() : "";
      const quote = devisId ? knownQuote(ctx.db.quotes, devisId) : undefined;
      if (devisId && (!quote || !isAccepted(quote))) return fail(404, "Devis introuvable.");
      if (quote?.status === "ANNULE")
        return fail(409, "Ce devis a été annulé : aucune mission ne peut plus en être publiée.");

      const parsed = parseBody(missionPublishSchema, { ...(quote ? fromQuote(quote) : {}), ...body });
      if ("res" in parsed) return parsed.res;
      const v = parsed.data;

      const provider = v.proId ? providersOf(ctx.db).find((p) => p.id === v.proId) : undefined;
      if (v.proId && !provider) return fail(404, "Ce professionnel est introuvable.");
      if (provider && provider.category !== v.category)
        return fail(422, "Mission hors de la spécialité de ce prestataire.");

      const now = new Date().toISOString();
      const mission: WsMission = {
        id: newId("MIS"),
        proId: provider?.id ?? null,
        proUserId: provider?.userId ?? null,
        category: v.category,
        clientId: v.clientId || `ext-${newId("CLI").toLowerCase()}`,
        clientName: v.clientName,
        clientPhone: v.clientPhone,
        title: v.title,
        description: v.description,
        region: v.region,
        address: v.address,
        budgetFCFA: v.rewardFCFA,
        // Devis déjà payé par le client : jamais facturé deux fois.
        clientPriceFCFA: quote ? 0 : (v.clientPriceFCFA ?? 0),
        status: "NOUVELLE",
        scheduledAt: new Date(v.scheduledDate).toISOString(),
        createdAt: now,
        devisId: quote?.id,
      };
      missionsOf(ctx.db).unshift(mission);
      audit(
        ctx.user!.id,
        "ADMIN_MISSION_PUBLISHED",
        mission.id,
        provider ? `adressée à ${provider.fullName}` : `ouverte : ${mission.category}`,
      );
      commit();
      return ok({ mission: toMissionDTO(ctx.db, mission, ctx.user!.id, true) }, 201);
    }),
  },
  // DISPONIBLE ou ACCEPTEE seulement ; rien n'est crédité au prestataire. Déjà ANNULEE : même réponse.
  stopRoute("annulation", checkMissionCancel, "ADMIN_MISSION_CANCELLED"),
  // Mission déjà partie qui ne sera pas terminée : ANNULEE + interrompue, rien crédité ni encaissé.
  stopRoute("interruption", checkMissionInterrupt, "ADMIN_MISSION_INTERRUPTED"),
];
