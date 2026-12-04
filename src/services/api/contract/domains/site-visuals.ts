/**
 * Contrat API — Visuels du site (api/contracts/v1/contenu.yaml) : remplacer un visuel (photo, GIF / WebP animé),
 * le retirer, retrouver ses brouillons, les remettre en place, et la suppression définitive (ADMIN + code PIN).
 * Emplacements et messages : @/domains/contenu (site-visuals.ts). Permissions : contenu.visuels (lire, modifier),
 * contenu.corbeille (supprimer, réservée au super-administrateur) — voir route-permissions.ts.
 */
import { SITE_VISUAL_MSG, type VisualDraftReason } from "@/domains/contenu";
import { z } from "@/shared/validation";
import type { EndpointSpec } from "../endpoints";
import { E401, E403_ROLE, spec } from "./quotes/endpoint-common";

/** VisuelSiteDto — visuel en place sur un emplacement remplacé. */
export interface SiteVisualDTO {
  slot: string;
  url: string;
  alt?: string;
  updatedAt: string;
  updatedBy?: string;
}

/** BrouillonVisuelDto — ancien visuel gardé au nom de la personne qui l'a remplacé ou retiré. */
export interface VisualDraftDTO {
  /** VIS-0001… */
  id: string;
  slot: string;
  url: string;
  alt?: string;
  reason: VisualDraftReason;
  authorId: string;
  createdAt: string;
}

/** Corps de PUT /api/v1/contenu/admin/visuels/:slot. */
export interface SiteVisualInput {
  url: string;
  alt?: string;
}

/** https:// (2 048 caractères au plus) ; le mode démo garde les fichiers dans le navigateur (data:image/…, blob:). */
const VISUAL_URL = /^(https:\/\/[^\s]+|data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+|blob:[^\s]+)$/;

export const siteVisualSchema = z.object({
  url: z
    .string({ message: SITE_VISUAL_MSG.urlInvalid })
    .trim()
    .refine((v) => VISUAL_URL.test(v) && (v.startsWith("data:") || v.length <= 2048), SITE_VISUAL_MSG.urlInvalid),
  alt: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z
      .string()
      .trim()
      .max(200, "Le texte alternatif ne doit pas dépasser 200 caractères.")
      .refine((v) => !/[<>]/.test(v), "Le texte alternatif ne doit pas contenir de code HTML.")
      .optional(),
  ),
});

const BASE = "/api/v1/contenu/admin/visuels";
const DRAFTS = `${BASE}/brouillons`;
const E400_SLOT = { status: 400, when: SITE_VISUAL_MSG.slotUnknown };
const E404_DRAFT = { status: 404, when: `${SITE_VISUAL_MSG.draftNotFound} (inconnu ou brouillon d'une autre personne)` };
const VISUAL_AND_DRAFT = "{ visual: SiteVisualDTO, draft?: VisualDraftDTO (ancien visuel devenu brouillon REMPLACE) }";

export const SITE_VISUALS_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "nouveau.contenu.visuels.lister",
    method: "GET",
    path: "/api/v1/contenu/visuels",
    auth: "public",
    response: "{ visuals: SiteVisualDTO[] } — seulement les emplacements remplacés",
    errors: [],
  }),
  spec({
    id: "nouveau.contenu.visuels.remplacer",
    method: "PUT",
    path: `${BASE}/:slot`,
    auth: ["ADMIN"],
    request: "siteVisualSchema { url https:// (≤ 2 048), alt? ≤ 200 }",
    response: VISUAL_AND_DRAFT,
    errors: [E400_SLOT, { status: 400, when: SITE_VISUAL_MSG.urlInvalid }, E401, E403_ROLE],
    notes: "L'ancien remplacement (s'il existe) part dans les brouillons de la personne qui agit : jamais perdu.",
  }),
  spec({
    id: "nouveau.contenu.visuels.retirer",
    method: "DELETE",
    path: `${BASE}/:slot`,
    auth: ["ADMIN"],
    response: "{ draft: VisualDraftDTO } — visuel retiré, devenu brouillon RETIRE",
    errors: [E400_SLOT, E401, E403_ROLE, { status: 404, when: SITE_VISUAL_MSG.notReplaced }],
  }),
  spec({
    id: "nouveau.contenu.visuels.brouillons",
    method: "GET",
    path: DRAFTS,
    auth: ["ADMIN"],
    response: "{ drafts: VisualDraftDTO[] } — brouillons de la personne connectée, plus récents d'abord",
    errors: [E401, E403_ROLE],
  }),
  spec({
    id: "nouveau.contenu.visuels.restaurer",
    method: "POST",
    path: `${DRAFTS}/:id/restauration`,
    auth: ["ADMIN"],
    response: VISUAL_AND_DRAFT,
    errors: [E401, E403_ROLE, E404_DRAFT],
  }),
  spec({
    id: "nouveau.contenu.visuels.supprimerDefinitivement",
    method: "POST",
    path: `${DRAFTS}/:id/suppression-definitive`,
    auth: ["ADMIN"],
    request: "{ pin } — code PIN de l'ADMIN connecté",
    response: "{ deleted: true }",
    errors: [
      { status: 400, when: SITE_VISUAL_MSG.pinRequired },
      { status: 401, when: `${SITE_VISUAL_MSG.pinWrong} (1er au 4e essai)` },
      { status: 403, when: "Membre de l'équipe : ressource contenu.corbeille réservée au super-administrateur" },
      E404_DRAFT,
      { status: 429, when: `${SITE_VISUAL_MSG.pinLocked} (5e code faux, puis 15 minutes)` },
    ],
    notes: "Le vrai serveur supprime aussi le fichier Cloudinary s'il ne sert plus à aucun emplacement ni brouillon.",
  }),
];
