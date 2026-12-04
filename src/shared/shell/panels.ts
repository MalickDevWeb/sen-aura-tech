/**
 * Panneaux prêtés entre modules, lus dans le registre des modules fourni par la coque :
 *   coque : <ModulePanelsProvider registry={moduleRegistry}>…</ModulePanelsProvider>
 *   module : <ModulePanel id="documents.mes-documents" emptyAction={…} />
 * Le module qui affiche le panneau n'importe jamais celui qui le fournit (règle R9).
 */
import {
  createContext,
  createElement,
  lazy,
  Suspense,
  useContext,
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode,
} from "react";
import type { Loader, ModuleRegistry, PanelContracts, PanelId } from "./modules";

const RegistryContext = createContext<Pick<ModuleRegistry, "panelFor"> | null>(null);

export function ModulePanelsProvider({
  registry,
  children,
}: {
  registry: Pick<ModuleRegistry, "panelFor">;
  children: ReactNode;
}) {
  return createElement(RegistryContext.Provider, { value: registry }, children);
}

const lazyCache = new WeakMap<Loader<never>, LazyExoticComponent<ComponentType<never>>>();

function lazyPanel<P>(load: Loader<P>): LazyExoticComponent<ComponentType<P>> {
  let component = lazyCache.get(load as Loader<never>) as LazyExoticComponent<ComponentType<P>> | undefined;
  if (!component) {
    component = lazy(() => load().then((c) => ({ default: c })));
    lazyCache.set(load as Loader<never>, component as LazyExoticComponent<ComponentType<never>>);
  }
  return component;
}

/** Affiche le panneau `id` d'un autre module (rien si aucun module branché ne le fournit). */
export function ModulePanel<K extends PanelId>(props: { id: K; fallback?: ReactNode } & PanelContracts[K]) {
  const { id, fallback = null, ...rest } = props;
  const load = useContext(RegistryContext)?.panelFor(id);
  if (!load) return null;
  const Panel = lazyPanel(load) as unknown as ComponentType<object>;
  return createElement(Suspense, { fallback }, createElement(Panel, rest));
}
