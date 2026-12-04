/**
 * Faux serveur — offres de recrutement (api/contracts/v1/contenu.yaml) : liste publique (PUBLIEE, dans le délai),
 * et pour l'équipe (contenu.recrutement) : liste, création (BROUILLON), modification, changement de statut
 * (offerLifecycle ; publication refusée si la date limite est dépassée).
 */
import {
  OFFER_STATUSES,
  OFFER_STATUS_LABELS,
  OFFER_TYPES,
  RECRUITMENT_MSG,
  checkOfferTransition,
  isDeadlinePassed,
  isOfferOpen,
} from "@/domains/contenu";
import { offerStatusSchema, recruitmentOfferSchema } from "../../../../contract/domains/recrutement";
import { audit, commit } from "../../db";
import { fail, ok, type MockContext, type MockRoute } from "../../router";
import { nextNumber, parse } from "../quotes/shared";
import { recruitment, toOfferDTO, toPublicOfferDTO, type OfferRow } from "./store";

const ADMIN = "/api/v1/contenu/admin/offres-recrutement";
/** Tri du plus récent au plus ancien sur une date facultative. */
const desc = (a?: string, b?: string) => (Date.parse(b || "") || 0) - (Date.parse(a || "") || 0);

/** Filtre `?name=` d'une liste fermée : valeur, absent (undefined), ou null si invalide. */
export function closedFilter<T extends string>(ctx: MockContext, name: string, values: readonly T[]) {
  const raw = ctx.query.get(name);
  if (!raw) return undefined;
  return (values as readonly string[]).includes(raw) ? (raw as T) : null;
}

function findOffer(ctx: MockContext) {
  const d = recruitment(ctx.db);
  return { d, offer: d.recruitmentOffers.find((o) => o.id === ctx.params.id) };
}

export const offerRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/v1/contenu/offres-recrutement",
    auth: "public",
    handler: (ctx) => {
      const type = closedFilter(ctx, "type", OFFER_TYPES);
      if (type === null) return fail(400, RECRUITMENT_MSG.invalidFilter("type"));
      const offers = recruitment(ctx.db)
        .recruitmentOffers.filter((o) => isOfferOpen(o) && (!type || o.type === type))
        .sort((a, b) => desc(a.publishedAt, b.publishedAt))
        .map(toPublicOfferDTO);
      return ok({ offers });
    },
  },
  {
    method: "GET",
    path: ADMIN,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const status = closedFilter(ctx, "status", OFFER_STATUSES);
      if (status === null) return fail(400, RECRUITMENT_MSG.invalidFilter("status"));
      const d = recruitment(ctx.db);
      const offers = d.recruitmentOffers
        .filter((o) => !status || o.status === status)
        .sort((a, b) => desc(a.createdAt, b.createdAt))
        .map((o) => toOfferDTO(d, o));
      return ok({ offers });
    },
  },
  {
    method: "POST",
    path: ADMIN,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const parsed = parse(recruitmentOfferSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = recruitment(ctx.db);
      const offer = {
        ...parsed.data,
        id: nextNumber(
          "OFR",
          d.recruitmentOffers.map((o) => o.id),
        ),
        status: "BROUILLON",
        createdAt: new Date().toISOString(),
        createdBy: ctx.user!.id,
      } as OfferRow;
      d.recruitmentOffers.unshift(offer);
      audit(ctx.user!.id, "OFFER_CREATED", offer.id, offer.title);
      commit();
      return ok({ offer: toOfferDTO(d, offer) }, 201);
    },
  },
  {
    method: "PUT",
    path: `${ADMIN}/:id`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const { d, offer } = findOffer(ctx);
      if (!offer) return fail(404, RECRUITMENT_MSG.offerNotFound);
      const parsed = parse(recruitmentOfferSchema, ctx.body);
      if (parsed.error) return parsed.error;
      Object.assign(offer, parsed.data, { deadline: parsed.data.deadline, updatedAt: new Date().toISOString() });
      audit(ctx.user!.id, "OFFER_UPDATED", offer.id, offer.title);
      commit();
      return ok({ offer: toOfferDTO(d, offer) });
    },
  },
  {
    method: "PUT",
    path: `${ADMIN}/:id/statut`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const { d, offer } = findOffer(ctx);
      if (!offer) return fail(404, RECRUITMENT_MSG.offerNotFound);
      const parsed = parse(offerStatusSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const to = parsed.data.status;
      if (offer.status === to) return ok({ offer: toOfferDTO(d, offer) });
      const refused = checkOfferTransition(offer.status, to);
      if (refused) return fail(409, refused);
      if (to === "PUBLIEE" && isDeadlinePassed(offer.deadline)) return fail(422, RECRUITMENT_MSG.deadlinePassed);
      const now = new Date().toISOString();
      Object.assign(offer, { status: to, updatedAt: now }, to === "PUBLIEE" ? { publishedAt: now } : {});
      audit(ctx.user!.id, "OFFER_STATUS", offer.id, `${offer.id} · ${OFFER_STATUS_LABELS[to]}`);
      commit();
      return ok({ offer: toOfferDTO(d, offer) });
    },
  },
];
