/**
 * Faux serveur — Visuels du site (api/contracts/v1/contenu.yaml) : emplacements remplacés (lecture publique),
 * remplacement et retrait (l'ancien visuel part dans les brouillons de la personne qui agit), brouillons,
 * restauration, suppression définitive (ADMIN, code PIN ; 5 codes faux → 15 minutes de blocage).
 * Collections ajoutées à la base à la volée (comme le recrutement).
 */
import { SITE_VISUAL_KEYS, SITE_VISUAL_MSG, type VisualDraftReason } from "@/domains/contenu";
import { siteVisualSchema, type SiteVisualDTO, type VisualDraftDTO } from "../../../contract/domains/site-visuals";
import { audit, commit, hashPin, type MockDbData } from "../db";
import { fail, ok, type MockContext, type MockRoute } from "../router";
import { pad, parse } from "./quotes/shared";

const PIN_MAX_TRIES = 5;
const PIN_LOCK_MS = 15 * 60 * 1000;
const BASE = "/api/v1/contenu/admin/visuels";
const DRAFTS = `${BASE}/brouillons`;

type VisualsDb = MockDbData & {
  siteVisuals: SiteVisualDTO[];
  visualDrafts: VisualDraftDTO[];
  visualDraftSeq: number;
  visualPinTries: Record<string, { failed: number; lockedUntil?: number }>;
};

function visuals(d: MockDbData): VisualsDb {
  const x = d as VisualsDb;
  x.siteVisuals ??= [];
  x.visualDrafts ??= [];
  x.visualDraftSeq ??= 0;
  x.visualPinTries ??= {};
  return x;
}

/** Le visuel en place devient un brouillon de `authorId` (jamais perdu). */
function toDraft(d: VisualsDb, current: SiteVisualDTO, authorId: string, reason: VisualDraftReason): VisualDraftDTO {
  d.visualDraftSeq += 1;
  const draft: VisualDraftDTO = {
    id: `VIS-${pad(d.visualDraftSeq)}`,
    slot: current.slot,
    url: current.url,
    alt: current.alt,
    reason,
    authorId,
    createdAt: new Date().toISOString(),
  };
  d.visualDrafts.push(draft);
  return draft;
}

/** Met `next` en place sur son emplacement ; l'ancien visuel (s'il existe) devient un brouillon REMPLACE. */
function putInPlace(d: VisualsDb, next: SiteVisualDTO, authorId: string) {
  const i = d.siteVisuals.findIndex((v) => v.slot === next.slot);
  const draft = i >= 0 ? toDraft(d, d.siteVisuals[i], authorId, "REMPLACE") : undefined;
  if (i >= 0) d.siteVisuals[i] = next;
  else d.siteVisuals.push(next);
  return draft;
}

const userId = (ctx: MockContext) => ctx.user?.id ?? "";
const ownDraft = (d: VisualsDb, ctx: MockContext) =>
  d.visualDrafts.find((x) => x.id === ctx.params.id && x.authorId === userId(ctx));
const withoutUndefined = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export const siteVisualRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/v1/contenu/visuels",
    auth: "public",
    handler: (ctx) => ok({ visuals: visuals(ctx.db).siteVisuals.map(withoutUndefined) }),
  },
  {
    method: "GET",
    path: DRAFTS,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const mine = visuals(ctx.db).visualDrafts.filter((x) => x.authorId === userId(ctx));
      return ok({ drafts: [...mine].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(withoutUndefined) });
    },
  },
  {
    method: "PUT",
    path: `${BASE}/:slot`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      if (!SITE_VISUAL_KEYS.has(ctx.params.slot)) return fail(400, SITE_VISUAL_MSG.slotUnknown);
      const parsed = parse(siteVisualSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = visuals(ctx.db);
      const visual: SiteVisualDTO = withoutUndefined({
        slot: ctx.params.slot,
        url: parsed.data.url,
        alt: parsed.data.alt,
        updatedAt: new Date().toISOString(),
        updatedBy: userId(ctx),
      });
      const draft = putInPlace(d, visual, userId(ctx));
      audit(userId(ctx), "SITE_VISUAL_REPLACED", visual.slot);
      commit();
      return ok(draft ? { visual, draft: withoutUndefined(draft) } : { visual });
    },
  },
  {
    method: "DELETE",
    path: `${BASE}/:slot`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      if (!SITE_VISUAL_KEYS.has(ctx.params.slot)) return fail(400, SITE_VISUAL_MSG.slotUnknown);
      const d = visuals(ctx.db);
      const i = d.siteVisuals.findIndex((v) => v.slot === ctx.params.slot);
      if (i < 0) return fail(404, SITE_VISUAL_MSG.notReplaced);
      const draft = toDraft(d, d.siteVisuals[i], userId(ctx), "RETIRE");
      d.siteVisuals.splice(i, 1);
      audit(userId(ctx), "SITE_VISUAL_REMOVED", ctx.params.slot);
      commit();
      return ok({ draft: withoutUndefined(draft) });
    },
  },
  {
    method: "POST",
    path: `${DRAFTS}/:id/restauration`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const d = visuals(ctx.db);
      const draft = ownDraft(d, ctx);
      if (!draft) return fail(404, SITE_VISUAL_MSG.draftNotFound);
      d.visualDrafts = d.visualDrafts.filter((x) => x.id !== draft.id);
      const visual: SiteVisualDTO = withoutUndefined({
        slot: draft.slot,
        url: draft.url,
        alt: draft.alt,
        updatedAt: new Date().toISOString(),
        updatedBy: userId(ctx),
      });
      const replaced = putInPlace(d, visual, userId(ctx));
      audit(userId(ctx), "SITE_VISUAL_RESTORED", draft.id, draft.slot);
      commit();
      return ok(replaced ? { visual, draft: withoutUndefined(replaced) } : { visual });
    },
  },
  {
    method: "POST",
    path: `${DRAFTS}/:id/suppression-definitive`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      // Ressource contenu.corbeille réservée : la garde refuse déjà tout membre délégué ; défense en profondeur.
      if (ctx.team) return fail(403, SITE_VISUAL_MSG.adminOnly);
      const d = visuals(ctx.db);
      const draft = ownDraft(d, ctx);
      if (!draft) return fail(404, SITE_VISUAL_MSG.draftNotFound);
      const pin = typeof ctx.body?.pin === "string" ? ctx.body.pin.trim() : "";
      if (!pin) return fail(400, SITE_VISUAL_MSG.pinRequired);
      const tries = (d.visualPinTries[userId(ctx)] ??= { failed: 0 });
      if (tries.lockedUntil && tries.lockedUntil > Date.now()) return fail(429, SITE_VISUAL_MSG.pinLocked);
      if (ctx.user?.pinHash !== hashPin(pin)) {
        tries.failed += 1;
        const locked = tries.failed >= PIN_MAX_TRIES;
        if (locked) Object.assign(tries, { failed: 0, lockedUntil: Date.now() + PIN_LOCK_MS });
        commit();
        return locked ? fail(429, SITE_VISUAL_MSG.pinLocked) : fail(401, SITE_VISUAL_MSG.pinWrong);
      }
      d.visualPinTries[userId(ctx)] = { failed: 0 };
      d.visualDrafts = d.visualDrafts.filter((x) => x.id !== draft.id);
      audit(userId(ctx), "SITE_VISUAL_PURGED", draft.id, draft.slot);
      commit();
      return ok({ deleted: true });
    },
  },
];
