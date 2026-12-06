/**
 * Registre des modules : chaque métier DÉCLARE ce qu'il apporte (pages publiques, espace connecté par rôle,
 * interrupteur du Pilotage, contexte d'API) dans `features/<metier>/module.ts`. La coque (App, menus, sitemap)
 * lit le registre au lieu de connaître chaque métier.
 *
 * Conséquence : ajouter, retirer ou SORTIR un module (application séparée servie sous son chemin, Next.js
 * Multi-Zones) ne demande plus de toucher au cœur de l'application.
 */
import type { ComponentType, ReactNode } from "react";
import type { UserRole } from "@/services/api/contract/types";
import type { ModuleKey } from "@/config/system-config/modules";
import type { BoundedContext } from "@/services/api/contexts";
import type { DashboardMenuItem } from "@/shared/layouts/dashboard/DashboardLayout";

/** Chargement à la demande (le code du module n'entre pas dans le paquet initial). */
export type Loader<P = object> = () => Promise<ComponentType<P>>;

/** Page publique : les actions globales (devise, devis, panier, navigation) se lisent avec `useSiteNav()`. */
export interface ModulePage {
  /** Identifiant interne (« boutique ») */
  tab: string;
  /** Adresse publique (« /boutique ») */
  path: string;
  load: Loader;
  /** Habillage : « full » (en-tête + pied de page) ou « shop » (sans pied de page, comme une vraie boutique) */
  chrome?: "full" | "shop";
}

/** Menu d'un espace connecté (barre latérale, barre du bas sur mobile). */
export interface SpaceMenu {
  spaceLabel: string;
  roleLabel: string;
  items: DashboardMenuItem[];
  secondary?: DashboardMenuItem[];
  mobileTabs?: { id: string; label: string }[];
}

/** Ce que la coque transmet à un espace connecté. */
export interface SpaceProps {
  /** Onglet de l'espace affiché (identifiant d'une entrée du menu) */
  tab: string;
  setTab: (tab: string) => void;
}

/** Espace connecté apporté par un module pour un rôle. */
export interface ModuleSpace {
  role: UserRole;
  menu: SpaceMenu;
  load: Loader<SpaceProps>;
}

/**
 * Panneaux qu'un module prête aux espaces des autres modules : identifiant → propriétés reçues.
 * Le module qui l'affiche ne connaît que ce contrat (<ModulePanel id="…" />), jamais le module qui le fournit.
 */
export interface PanelContracts {
  /** Statut de la candidature ambassadeur du compte (rien s'il n'y en a pas) — fourni par « ambassadors ». */
  "ambassadeurs.ma-candidature": object;
  /** Statut de la candidature partenaire du compte (rien s'il n'y en a pas) — fourni par « partners ». */
  "partenaires.ma-candidature": object;
  /** Fenêtre de candidature partenaire — fournie par « partners ». */
  "partenaires.candidature": { open: boolean; onClose: () => void };
  /** Documents du compte (factures, certificats, devis) — fourni par « documents », affiché dans l'espace client. */
  "documents.mes-documents": { emptyAction?: ReactNode };
  /** Quelques produits de la Boutique (accueil mobile) — fourni par « shop » ; rien si le catalogue est vide. */
  "shop.apercu-accueil": { limit?: number };
  /** Quelques pros de la Marketplace, avec réservation (accueil mobile) — fourni par « marketplace ». */
  "marketplace.apercu-accueil": { limit?: number };
}
export type PanelId = keyof PanelContracts;
export type ModulePanels = { [K in PanelId]?: Loader<PanelContracts[K]> };

export interface AppModule {
  /** Identifiant stable (« shop », « academy »…) */
  id: string;
  label: string;
  /** Interrupteur « services ouverts / fermés » du Pilotage */
  toggle?: ModuleKey;
  /** Contexte d'API (services/api/contexts.ts) : futur microservice backend correspondant */
  apiContext?: BoundedContext;
  pages?: ModulePage[];
  spaces?: ModuleSpace[];
  /** Panneaux prêtés aux autres modules (chargés à la demande) */
  panels?: ModulePanels;
}

/** Déclaration d'un module (aide au typage). */
export function defineModule<T extends AppModule>(module: T): T {
  return module;
}

export interface ModuleRegistry {
  modules: readonly AppModule[];
  pages: readonly (ModulePage & { module: AppModule })[];
  pageForTab(tab: string): (ModulePage & { module: AppModule }) | undefined;
  pageForPath(pathname: string): (ModulePage & { module: AppModule }) | undefined;
  spaceFor(role: UserRole): (ModuleSpace & { module: AppModule }) | undefined;
  /** Chargement d'un panneau prêté par un module (undefined si aucun module branché ne le fournit) */
  panelFor<K extends PanelId>(id: K): Loader<PanelContracts[K]> | undefined;
  /** Page ouverte aux visiteurs selon le Pilotage (`isOn` = lecture de l'interrupteur) */
  isOpen(tab: string, isOn: (key: ModuleKey) => boolean): boolean;
}

/** Problèmes de déclaration : identifiant, onglet, chemin ou rôle déclarés deux fois, chemin invalide. */
export function checkModules(modules: readonly AppModule[]): string[] {
  const errors: string[] = [];
  const seen = new Map<string, string>();
  const claim = (key: string, owner: string) => {
    const prev = seen.get(key);
    if (prev) errors.push(`${key} déclaré par « ${prev} » et « ${owner} »`);
    else seen.set(key, owner);
  };
  for (const m of modules) {
    claim(`module ${m.id}`, m.id);
    for (const p of m.pages ?? []) {
      claim(`onglet ${p.tab}`, m.id);
      claim(`chemin ${p.path}`, m.id);
      if (!/^\/[a-z0-9-]*(\/[a-z0-9-]+)*$/.test(p.path)) errors.push(`chemin invalide « ${p.path} » (${m.id})`);
    }
    for (const s of m.spaces ?? []) claim(`espace ${s.role}`, m.id);
    for (const id of Object.keys(m.panels ?? {})) claim(`panneau ${id}`, m.id);
  }
  return errors;
}

export function createModuleRegistry(modules: readonly AppModule[]): ModuleRegistry {
  const errors = checkModules(modules);
  if (errors.length) throw new Error(`Registre des modules invalide :\n- ${errors.join("\n- ")}`);

  const pages = modules.flatMap((module) => (module.pages ?? []).map((p) => ({ ...p, module })));
  const spaces = modules.flatMap((module) => (module.spaces ?? []).map((s) => ({ ...s, module })));
  const byTab = new Map(pages.map((p) => [p.tab, p]));
  const byPath = new Map(pages.map((p) => [p.path, p]));

  return {
    modules,
    pages,
    pageForTab: (tab) => byTab.get(tab),
    pageForPath: (pathname) => byPath.get(pathname.replace(/\/+$/, "") || "/"),
    spaceFor: (role) => spaces.find((s) => s.role === role),
    panelFor: (id) => modules.find((m) => m.panels?.[id])?.panels?.[id],
    isOpen(tab, isOn) {
      const toggle = byTab.get(tab)?.module.toggle;
      return !toggle || isOn(toggle);
    },
  };
}
