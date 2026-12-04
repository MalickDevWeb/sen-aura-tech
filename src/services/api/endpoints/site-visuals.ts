/**
 * Visuels du site (contrat : contract/domains/site-visuals.ts) : lecture publique des emplacements remplacés,
 * remplacement / retrait (l'ancien visuel part dans les brouillons de la personne qui agit), brouillons, restauration,
 * suppression définitive (ADMIN, code PIN). Réponses passées par ../mappers/site-visuals.ts.
 */
import type { SiteVisualInput } from "../contract/domains/site-visuals";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import {
  toPurgedDraft,
  toRemovedVisual,
  toSiteVisuals,
  toVisualChange,
  toVisualDrafts,
} from "../mappers/site-visuals";

const ADMIN = "/api/v1/contenu/admin/visuels";
const slotPath = (slot: string) => `${ADMIN}/${encodeURIComponent(slot)}`;
const draftPath = (id: string) => `${ADMIN}/brouillons/${encodeURIComponent(id)}`;

export const siteVisualsApi = {
  /** GET /api/v1/contenu/visuels — public : seulement les emplacements remplacés. */
  list() {
    return mapped(request("GET", "/api/v1/contenu/visuels"), toSiteVisuals);
  },
  /** PUT …/:slot — 400 emplacement ou adresse invalide ; l'ancien visuel revient en `draft`. */
  replace(slot: string, input: SiteVisualInput) {
    return mapped(request("PUT", slotPath(slot), { body: input }), toVisualChange);
  },
  /** DELETE …/:slot — 404 si l'emplacement montre déjà le visuel livré avec le site. */
  remove(slot: string) {
    return mapped(request("DELETE", slotPath(slot)), toRemovedVisual);
  },
  /** GET …/brouillons — brouillons de la personne connectée, plus récents d'abord. */
  drafts() {
    return mapped(request("GET", `${ADMIN}/brouillons`), toVisualDrafts);
  },
  /** POST …/brouillons/:id/restauration — 404 brouillon inconnu ou d'une autre personne. */
  restore(id: string) {
    return mapped(request("POST", `${draftPath(id)}/restauration`), toVisualChange);
  },
  /** POST …/brouillons/:id/suppression-definitive — ADMIN ; 400 PIN absent, 401 PIN faux, 429 bloqué 15 min. */
  purge(id: string, pin: string) {
    return mapped(request("POST", `${draftPath(id)}/suppression-definitive`, { body: { pin } }), toPurgedDraft);
  },
};
