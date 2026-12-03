/**
 * Administration : publication d'une mission pour les prestataires (POST /api/v1/prestations/admin/missions).
 * Règles et messages : api/contracts/v1/prestations.yaml (`nouveau.prestations.admin.missions.publier`).
 */
import { missionPublishSchema } from "../../../../contract/domains/prestations-v1";
import type { QuoteRequestDTO } from "../../../../contract/types";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { missionsOf, parseBody, providersOf, toMissionDTO, withSeed, type WsMission } from "./shared";

/** Devis accepté par le client (projection DevisAcceptes du futur service). */
const acceptedQuote = (quotes: QuoteRequestDTO[], id: string) =>
  quotes.find((q) => q.id === id && (q.status === "VALIDE" || q.clientDecision === "ACCEPTED"));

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
      const quote = devisId ? acceptedQuote(ctx.db.quotes, devisId) : undefined;
      if (devisId && !quote) return fail(404, "Devis introuvable.");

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
];
