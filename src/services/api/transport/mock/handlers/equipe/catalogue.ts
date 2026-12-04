/**
 * Catalogue des permissions du faux serveur : copie de api/contracts/v1/permissions.json, à régénérer quand les
 * contrats changent (le frontend n'importe jamais ../api). 41 ressources ; `reserved` = jamais délégable.
 */
import type { TeamAction, TeamResource } from "@/domains/identite";

const r = (id: string, label: string, actions: TeamAction[], reserved = false): TeamResource => ({
  id,
  module: id.split(".")[0],
  label,
  actions,
  reserved,
});

export const TEAM_ACTION_ORDER: TeamAction[] = ["lire", "creer", "modifier", "supprimer", "valider", "exporter"];

export const PERMISSIONS_CATALOG: TeamResource[] = [
  r("abonnements.tarifs", "Tarifs des formules d'abonnement", ["lire", "creer"], true),
  r("academy.baremes", "Barème de l'Academy", ["lire", "creer"], true),
  r("academy.formations", "Formations (toutes)", ["lire", "creer", "modifier", "supprimer"]),
  r("academy.inscriptions", "Inscriptions et leurs paiements", ["lire", "valider"]),
  r("academy.reversements", "Reversements aux formateurs", ["lire", "valider"]),
  r("ambassadeurs.baremes", "Barème des commissions", ["lire", "creer"], true),
  r("ambassadeurs.candidatures", "Candidatures ambassadeur", ["lire", "valider"]),
  r("ambassadeurs.commissions", "Commissions et statistiques du programme", ["lire"]),
  r("ambassadeurs.prospects", "Prospects des ambassadeurs", ["lire"]),
  r("ambassadeurs.retraits", "Retraits des ambassadeurs", ["lire", "valider"]),
  r("avis.avis", "Avis (modération)", ["lire", "valider"]),
  r("avis.fiabilite", "Fiabilité des professionnels", ["lire"]),
  r("commerce.commandes", "Commandes de la boutique", ["lire", "modifier"]),
  r("commerce.produits", "Produits de la boutique", ["lire", "creer", "modifier", "supprimer"]),
  r("contenu.site", "Contenu du site public", ["modifier"]),
  r("contenu.recrutement", "Offres de recrutement", ["lire", "creer", "modifier"]),
  r("contenu.talents", "Candidatures reçues (vivier, offres, bénévolat)", ["lire", "modifier"]),
  r("contenu.visuels", "Visuels du site (photos, GIF) et brouillons", ["lire", "modifier"]),
  r("contenu.corbeille", "Suppression définitive des visuels (code PIN)", ["supprimer"], true),
  r("devis.devis", "Devis", ["lire", "modifier", "supprimer"]),
  r("documents.baremes", "Barème fiscal", ["lire", "creer"], true),
  r("documents.factures", "Factures", ["lire", "supprimer"]),
  r("identite.comptes", "Comptes utilisateurs", ["lire", "creer", "modifier", "supprimer"]),
  r("identite.profils", "Profils métier (validation)", ["lire", "supprimer", "valider"]),
  r("identite.consultations", "« Voir comme » un utilisateur", ["creer"], true),
  r("identite.equipe", "Équipe : rôles et délégations", ["lire", "creer", "modifier", "supprimer"], true),
  r("paiements.baremes", "Barème des reversements", ["lire", "creer"], true),
  r("paiements.moyens", "Moyens d'encaissement et clés", ["lire", "modifier"], true),
  r("paiements.paiements", "Paiements", ["lire", "modifier", "supprimer", "valider"]),
  r("paiements.reversements", "Reversements à traiter", ["lire", "valider"]),
  r("partenaires.baremes", "Barème des partenaires", ["lire", "creer"], true),
  r("partenaires.partenaires", "Partenaires", ["lire", "valider"]),
  r("partenaires.projets", "Projets apportés par les partenaires", ["lire", "creer", "modifier"]),
  r("plateforme.journal", "Journal d'audit", ["lire"]),
  r("plateforme.espaces", "Parcours des espaces (aperçu)", ["lire"]),
  r("plateforme.securite", "Sécurité : réglages et adresses bloquées", ["lire", "modifier"], true),
  r("prestations.prestataires", "Certification des prestataires", ["lire", "valider"]),
  r("prestations.missions", "Missions", ["lire", "creer", "modifier", "supprimer"]),
  r("prestations.reservations", "Réservations", ["lire"]),
  r("support.tickets", "Tickets du support", ["lire", "modifier"]),
  r("techniques.notifications", "Messages WhatsApp", ["creer"]),
];
