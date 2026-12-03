/**
 * Outils pour déclarer les pages d'un module.
 *   load: () => import(".").then((m) => withSiteNav(m.BoutiqueView, (nav) => ({ currency: nav.currency, onOpenCart: nav.openCart })))
 * `withSiteNav` adapte une page qui reçoit encore ses actions en propriétés ; une page qui lit `useSiteNav()`
 * elle-même se déclare directement : `load: () => import(".").then((m) => m.AboutPage)`.
 */
import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";
import { useSiteNav, type SiteNav } from "@/shared/state/SiteNavContext";
import type { Loader } from "./modules";

export function withSiteNav<P extends object>(
  Component: ComponentType<P>,
  toProps: (nav: SiteNav) => P,
): ComponentType {
  function RoutedPage() {
    return createElement(Component, toProps(useSiteNav()));
  }
  RoutedPage.displayName = `Page(${Component.displayName || Component.name || "module"})`;
  return RoutedPage;
}

const lazyCache = new WeakMap<Loader, LazyExoticComponent<ComponentType>>();

/** Composant chargé à la demande pour une page du registre (créé une seule fois par page). */
export function lazyPage(load: Loader): LazyExoticComponent<ComponentType> {
  let component = lazyCache.get(load);
  if (!component) {
    component = lazy(() => load().then((c) => ({ default: c })));
    lazyCache.set(load, component);
  }
  return component;
}
