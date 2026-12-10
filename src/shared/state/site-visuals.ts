/**
 * Visuels du site remplacés depuis l'administration (Administration → Visuels du site) : liste publique chargée une
 * fois au démarrage (hydrateSiteVisuals), puis tenue à jour par l'administration après chaque action.
 * `useSiteVisual(emplacement)` renvoie le visuel publié, sinon celui livré avec le site (defaultSrc).
 */
import { useSyncExternalStore } from "react";
import { siteVisualSlot } from "@/domains/contenu";
import type { SiteVisualDTO } from "@/services/api/contract/domains/site-visuals";
import { siteVisualsApi } from "@/services/api/endpoints/site-visuals";
import type { HeroBanner } from "@/shared/ui";

let visuals: ReadonlyMap<string, SiteVisualDTO> = new Map();
const listeners = new Set<() => void>();

function publish(next: Map<string, SiteVisualDTO>) {
  visuals = next;
  listeners.forEach((l) => l());
}

/** Charge les visuels publiés (démarrage de l'application et retour sur l'onglet). */
export async function hydrateSiteVisuals(): Promise<void> {
  if (typeof window === "undefined") return;
  const res = await siteVisualsApi.list().catch(() => null);
  if (!res?.ok || !res.data) return;
  const next = new Map<string, SiteVisualDTO>(
    res.data.visuals.map((v): [string, SiteVisualDTO] => [v.slot, v]),
  );
  const unchanged =
    next.size === visuals.size &&
    Array.from(next.entries()).every(([slot, v]) => {
      const prev = visuals.get(slot);
      return prev?.url === v.url && prev?.alt === v.alt;
    });
  if (!unchanged) publish(next);
}

/** Après un remplacement ou une restauration : le site l'affiche aussitôt. */
export function rememberSiteVisual(visual: SiteVisualDTO) {
  publish(new Map(visuals).set(visual.slot, visual));
}

/** Après un retrait : retour au visuel par défaut. */
export function forgetSiteVisual(slot: string) {
  const next = new Map(visuals);
  next.delete(slot);
  publish(next);
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const EMPTY: ReadonlyMap<string, SiteVisualDTO> = new Map();

/** Tous les visuels publiés (administration). */
export const useSiteVisuals = () =>
  useSyncExternalStore(
    subscribe,
    () => visuals,
    () => EMPTY,
  );

export interface ResolvedVisual {
  src: string;
  alt?: string;
  /** Un remplacement est publié pour cet emplacement */
  replaced: boolean;
  /** Image distante ou animée : servie telle quelle (next/image ne la recadre pas, le GIF reste animé) */
  unoptimized: boolean;
}

export const isAnimatedOrRemote = (src: string) => /^(https?:\/\/|data:|blob:)/.test(src) || /\.gif(\?|$)/i.test(src);

/**
 * Visuel d'un emplacement : remplacement publié, sinon `fallback` (ou le visuel livré avec le site).
 * Sans emplacement, renvoie simplement `fallback`.
 */
export function useSiteVisual(slot: string | undefined, fallback?: string): ResolvedVisual {
  const current = useSiteVisuals();
  const override = slot ? current.get(slot) : undefined;
  const src = override?.url || fallback || (slot ? siteVisualSlot(slot)?.defaultSrc : undefined) || "";
  return { src, alt: override?.alt, replaced: !!override, unoptimized: isAnimatedOrRemote(src) };
}

/** Bannière de page avec son emplacement : le visuel publié remplace celui de la marque (même texte alternatif). */
export function useSiteBanner(slot: string, banner: HeroBanner): HeroBanner;
export function useSiteBanner(slot: string, banner: HeroBanner | undefined): HeroBanner | undefined;
export function useSiteBanner(slot: string, banner: HeroBanner | undefined): HeroBanner | undefined {
  const v = useSiteVisual(slot, banner?.src);
  if (!banner) return banner;
  return v.replaced ? { ...banner, src: v.src, alt: v.alt || banner.alt, unoptimized: v.unoptimized } : banner;
}
