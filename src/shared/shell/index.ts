/**
 * Contrat de la coque (« shell ») : tout ce qu'un module a le droit de connaître de l'application.
 *   - session : useSession(), getSession(), sessionActions
 *   - panier  : useCart(), getCart(), cartActions
 *   - événements typés : emit(), on(), useAppEvent()
 *   - visiteur sans compte : guestContact (nom et téléphone repris à la création du compte)
 *   - création de compte pour un rôle : signupIntent (« Ouvrir ma boutique » → vendeur déjà choisi)
 *   - modules : defineModule() et le type AppModule (registre des pages, des espaces et des panneaux prêtés)
 *   - panneaux : <ModulePanel id="…" /> affiche le panneau prêté par un autre module
 *   - équipe : useTeamRights(), useCan(ressource, action), espace « Équipe » (useTeamSpace, setTeamSpace)
 * Un module qui n'importe que ce contrat (et shared/ui, services/*) peut être sorti dans sa propre
 * application : il suffira que celle-ci fournisse le même contrat.
 */
export * from "./events";
export * from "./session";
export * from "./cart";
export * from "./session-data";
export * from "./guest-contact";
export * from "./signup-intent";
export * from "./modules";
export * from "./pages";
export * from "./panels";
export * from "./team";
export { confirmAction, alertInfo, askText, type ConfirmOptions, type TextOptions } from "./dialogs";
/** Visuels du site remplaçables depuis l'administration (photo ou GIF) */
export {
  useSiteVisual,
  useSiteBanner,
  useSiteVisuals,
  rememberSiteVisual,
  forgetSiteVisual,
  hydrateSiteVisuals,
  type ResolvedVisual,
} from "@/shared/state/site-visuals";
/** Actions globales du site public (devise, devis, panier, connexion, navigation) */
export { useSiteNav, type SiteNav } from "@/shared/state/SiteNavContext";
