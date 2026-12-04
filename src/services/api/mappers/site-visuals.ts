/**
 * Mappeurs des visuels du site : visuel en place et brouillons.
 * Contrat : contract/domains/site-visuals.ts (api/contracts/v1/contenu.yaml : VisuelSiteDto, BrouillonVisuelDto).
 */
import { VISUAL_DRAFT_REASONS } from "@/domains/contenu";
import type { SiteVisualDTO, VisualDraftDTO } from "../contract/domains/site-visuals";
import { f, mapper, shape } from "./core";

export const toSiteVisual = mapper<SiteVisualDTO>({
  slot: f.str(),
  url: f.str(),
  alt: f.optStr(),
  updatedAt: f.date(),
  updatedBy: f.optStr(),
});

/** Raison illisible → RETIRE (le brouillon reste visible et restaurable). */
export const toVisualDraft = mapper<VisualDraftDTO>({
  id: f.str(),
  slot: f.str(),
  url: f.str(),
  alt: f.optStr(),
  reason: f.oneOf(VISUAL_DRAFT_REASONS, "RETIRE"),
  authorId: f.str(),
  createdAt: f.date(),
});

export const toSiteVisuals = shape({ visuals: f.list(toSiteVisual) });
export const toVisualDrafts = shape({ drafts: f.list(toVisualDraft) });
export const toVisualChange = shape({ visual: f.obj(toSiteVisual), draft: f.optObj(toVisualDraft) });
export const toRemovedVisual = shape({ draft: f.obj(toVisualDraft) });
export const toPurgedDraft = shape({ deleted: f.bool() });
