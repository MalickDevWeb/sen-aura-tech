/**
 * Onglets de la console d'administration ouverts à un membre de l'équipe : table onglet → ressources, écrite UNE
 * fois. Un onglet est proposé si le membre a au moins une action sur l'une de ses ressources. Les onglets absents
 * de la table (tableau de bord, pilotage, sécurité, équipe) restent réservés au super-administrateur.
 * Affichage seulement : le serveur revérifie chaque route (garde centrale).
 */
import type { MyTeamRightsDTO } from "@/services/api/contract/domains/equipe";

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
  academy: ["academy.formations", "academy.inscriptions", "academy.reversements"],
  logs: ["plateforme.journal"],
  missions: ["prestations.missions", "prestations.prestataires", "prestations.reservations"],
  support: ["support.tickets"],
  settings: ["contenu.site"],
  visuals: ["contenu.visuels"],
};

/** Le membre peut-il ouvrir cet onglet ? (super-administrateur : tous) */
export function canOpenAdminTab(rights: MyTeamRightsDTO, tab: string): boolean {
  if (rights.superAdmin) return true;
  const resources = ADMIN_TAB_RESOURCES[tab];
  return !!resources && rights.permissions.some((p) => resources.includes(p.resource) && p.actions.length > 0);
}

/** Onglets ouverts au membre, dans l'ordre donné (ex. l'ordre du menu d'administration). */
export const allowedAdminTabs = (rights: MyTeamRightsDTO, tabs: readonly string[]): string[] =>
  tabs.filter((t) => canOpenAdminTab(rights, t));
