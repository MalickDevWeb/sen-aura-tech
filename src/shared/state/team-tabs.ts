/**
 * Onglets de la console d'administration ouverts à un membre de l'équipe : table onglet → ressources, écrite UNE
 * fois. Un onglet est proposé si le membre a au moins une action sur l'une de ses ressources. Les onglets absents
 * de la table (tableau de bord, pilotage, sécurité, équipe) restent réservés au super-administrateur.
 * Affichage seulement : le serveur revérifie chaque route (garde centrale).
 */
import type { MyTeamRightsDTO } from "@/services/api/contract/domains/equipe";
import { useIsSuperAdmin, useTeamRights } from "./team-rights";

export const ADMIN_TAB_RESOURCES: Readonly<Record<string, readonly string[]>> = {
  quotes: ["devis.devis"],
  users: ["identite.comptes", "identite.profils"],
  reliability: ["avis.avis", "avis.fiabilite"],
  spaces: ["plateforme.espaces"],
  ambassadors: [
    "ambassadeurs.candidatures",
    "ambassadeurs.prospects",
    "ambassadeurs.commissions",
    "ambassadeurs.retraits",
  ],
  partners: ["partenaires.partenaires", "partenaires.projets"],
  recruitment: ["contenu.talents", "contenu.recrutement"],
  store: ["commerce.produits", "commerce.commandes"],
  shop: ["commerce.produits", "commerce.commandes"],
  payments: ["paiements.paiements", "paiements.reversements", "documents.factures"],
  academy: ["academy.formations", "academy.groupes_whatsapp", "academy.inscriptions", "academy.reversements"],
  logs: ["plateforme.journal"],
  errors: ["plateforme.erreurs"],
  missions: ["prestations.missions", "prestations.reservations"],
  pros: ["prestations.prestataires"],
  support: ["support.tickets"],
  settings: ["contenu.site"],
  visuals: ["contenu.visuels"],
};

/** Ressources sans action « lire » au catalogue (permissions.json) : leur seule action ouvre l'écran. */
const WRITE_ONLY_RESOURCES: readonly string[] = ["contenu.site"];

/**
 * Le membre peut-il ouvrir cet onglet ? Il lui faut « lire » sur l'une de ses ressources (ou l'action d'une ressource
 * sans lecture, ex. contenu du site). Super-administrateur : tous.
 */
export function canOpenAdminTab(rights: MyTeamRightsDTO, tab: string): boolean {
  if (rights.superAdmin) return true;
  const resources = ADMIN_TAB_RESOURCES[tab];
  return (
    !!resources &&
    rights.permissions.some(
      (p) =>
        resources.includes(p.resource) &&
        (p.actions.includes("lire") || (WRITE_ONLY_RESOURCES.includes(p.resource) && p.actions.length > 0)),
    )
  );
}

/** Lien, bouton ou compteur qui mène à un autre onglet : à afficher ? (même règle que le menu) */
export function useCanOpenTab(tab: string): boolean {
  const rights = useTeamRights();
  return useIsSuperAdmin() || canOpenAdminTab(rights, tab);
}

/** Onglets ouverts au membre, dans l'ordre donné (ex. l'ordre du menu d'administration). */
export const allowedAdminTabs = (rights: MyTeamRightsDTO, tabs: readonly string[]): string[] =>
  tabs.filter((t) => canOpenAdminTab(rights, t));
