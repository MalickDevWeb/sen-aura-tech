/**
 * Comptes TEST du mode démo (PIN connus). Repris dans API_CONTRACT.md.
 * Ne servent QU'AU faux serveur : ils n'existent pas sur le vrai backend.
 */
import type { UserRole } from "../../contract/types";

export interface TestAccount {
  id: string;
  label: string;
  fullName: string;
  /** Rang dans la liste du mode démo (les comptes « en attente » servent aux validations admin). */
  group: "principal" | "attente";
  /** 9 chiffres, saisis tels quels dans le formulaire de connexion. */
  phone: string;
  pin: string;
  role: UserRole;
  region: string;
  email: string;
  notes: string;
}

export const TEST_ACCOUNTS: TestAccount[] = [
  {
    id: "usr-test-client",
    group: "principal",
    label: "Client",
    fullName: "Awa Ndiaye",
    phone: "771000001",
    pin: "1111",
    role: "CLIENT",
    region: "Dakar",
    email: "awa.ndiaye@test.senauratech.sn",
    notes:
      "2 devis (1 à chiffrer, 1 proposition à accepter), 4 commandes (1 multi-vendeurs, 1 impayée encore annulable, 1 annulée faute de paiement), 2 réservations, 1 formation en cours, 1 ticket.",
  },
  {
    id: "usr-test-pro",
    group: "principal",
    label: "Prestataire Pro",
    fullName: "Moussa Diop",
    phone: "771000002",
    pin: "2222",
    role: "PROFESSIONAL",
    region: "Dakar",
    email: "moussa.diop@test.senauratech.sn",
    notes:
      "Électricien validé : 4 missions (nouvelle, acceptée, en cours, terminée) + 2 missions ouvertes, 2 réalisations, 2 retraits (1 payé, 1 en attente).",
  },
  {
    id: "usr-test-vendeur-1",
    group: "principal",
    label: "Vendeur A",
    fullName: "Fatou Sall",
    phone: "771000003",
    pin: "3333",
    role: "VENDEUR",
    region: "Dakar",
    email: "fatou.sall@test.senauratech.sn",
    notes:
      "« Sall Tech Store » : 4 produits ; 5 commandes les contenant (dont 2 mixtes avec Vendeur B, 1 d'un client au compte supprimé).",
  },
  {
    id: "usr-test-vendeur-2",
    group: "principal",
    label: "Vendeur B",
    fullName: "Ibrahima Fall",
    phone: "771000004",
    pin: "4444",
    role: "VENDEUR",
    region: "Thiès",
    email: "ibrahima.fall@test.senauratech.sn",
    notes: "« Fall Énergie Solaire » : 4 produits ; 3 commandes les contenant (dont 2 mixtes avec Vendeur A).",
  },
  {
    id: "usr-test-formateur-1",
    group: "principal",
    label: "Formateur A",
    fullName: "Aminata Sy",
    phone: "771000005",
    pin: "5555",
    role: "FORMATEUR",
    region: "Dakar",
    email: "aminata.sy@test.senauratech.sn",
    notes: "« Aminata Sy Academy » : 2 formations publiées, 5 apprenants inscrits (1 certifié).",
  },
  {
    id: "usr-test-formateur-2",
    group: "principal",
    label: "Formateur B",
    fullName: "Cheikh Ba",
    phone: "771000006",
    pin: "6666",
    role: "FORMATEUR",
    region: "Saint-Louis",
    email: "cheikh.ba@test.senauratech.sn",
    notes: "« Ba Réseaux & Sécurité » : 2 formations publiées + 1 brouillon, 4 apprenants (1 certifié).",
  },
  {
    id: "usr-test-ambassadeur",
    group: "principal",
    label: "Ambassadeur",
    fullName: "Ousmane Gueye",
    phone: "771000007",
    pin: "7777",
    role: "AMBASSADOR",
    region: "Thiès",
    email: "ousmane.gueye@test.senauratech.sn",
    notes: "Code SAT-AMB-0007 : 3 prospects (1 projet signé), 2 commissions, 1 retrait en attente, 1 commande.",
  },
  {
    id: "usr-test-partenaire",
    group: "principal",
    label: "Partenaire",
    fullName: "Mariama Diallo",
    phone: "771000008",
    pin: "8888",
    role: "CLIENT",
    region: "Dakar",
    email: "mariama.diallo@test.senauratech.sn",
    notes:
      "« Teranga Digital SARL » (partenaire validé) : 3 projets partenaires, 1 devis validé, 1 commande, 1 certificat. Compte CLIENT : pas de rôle PARTENAIRE dans le contrat.",
  },
  {
    id: "usr-test-admin",
    group: "principal",
    label: "Administrateur",
    fullName: "Admin SEN AURA (TEST)",
    phone: "771000009",
    pin: "9999",
    role: "ADMIN",
    region: "Thiès",
    email: "admin@test.senauratech.sn",
    notes:
      "Voit tout : devis, commandes, comptes, config du site ; à valider : 1 pro, 1 vendeur, 2 candidatures ambassadeur, 1 partenaire, retraits en attente.",
  },
  {
    id: "usr-test-pro-attente",
    group: "attente",
    label: "Pro en attente",
    fullName: "Lamine Faye",
    phone: "771000010",
    pin: "1010",
    role: "PROFESSIONAL",
    region: "Kaolack",
    email: "lamine.faye@test.senauratech.sn",
    notes: "Inscription pro non encore validée par l'admin (bandeau « en attente »).",
  },
  {
    id: "usr-test-vendeur-attente",
    group: "attente",
    label: "Vendeur en attente",
    fullName: "Rokhaya Sène",
    phone: "771000011",
    pin: "1212",
    role: "VENDEUR",
    region: "Ziguinchor",
    email: "rokhaya.sene@test.senauratech.sn",
    notes: "Boutique « Sène Mode & Tech » en attente de validation (abonnement non payé).",
  },
  {
    id: "usr-test-equipe",
    group: "principal",
    label: "Membre de l'équipe",
    fullName: "TEST Équipe Support",
    phone: "771000012",
    pin: "1111",
    role: "CLIENT",
    region: "Dakar",
    email: "equipe.support@test.senauratech.sn",
    notes:
      "Compte client + délégation « Support client » (tout) : voit l'« Espace Équipe » (onglet Support : tous les tickets, statut modifiable) ; le reste de l'administration lui est refusé (403).",
  },
];
