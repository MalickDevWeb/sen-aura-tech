/**
 * Données de démo — devis acceptés à régler, devis annulé, fiche partenaire anonymisée et projets partenaires d'origine
 * devis (contrats v1 devis / partenaires : M8, M14, M21).
 */
import type { QuoteRequestDTO } from "../../../contract/types";
import { formatPhone, type MockPartner, type MockPartnerProject } from "../db";
import { ID, daysAgo } from "./helpers";

const awa = {
  userId: ID.client,
  userName: "Awa Ndiaye",
  userPhone: formatPhone("771000001"),
  userEmail: "awa.ndiaye@test.senauratech.sn",
  userRegion: "Dakar",
};

/** Awa : un devis accepté à régler (apporté par Teranga Digital), un devis annulé après acceptation. */
export const demoQuotes = (): QuoteRequestDTO[] => [
  {
    id: "DEV-2026-0004",
    ...awa,
    pole: "INFRASTRUCTURES_TECHNIQUES",
    serviceTitle: "Câblage réseau d'un cabinet comptable",
    description: "Câblage catégorie 6 de 12 postes, baie de brassage et point d'accès Wi-Fi.",
    region: "Dakar",
    budgetFCFA: 350000,
    proposalAmountFCFA: 320000,
    items: [{ description: "Câblage 12 postes + baie", quantity: 1, unitPriceFCFA: 320000, totalFCFA: 320000 }],
    status: "VALIDE",
    clientDecision: "ACCEPTED",
    paymentStatus: "EN_ATTENTE",
    partnerCode: "PART-001",
    partnerName: "Teranga Digital SARL",
    publishedAt: daysAgo(6),
    createdAt: daysAgo(10),
  },
  {
    id: "DEV-2026-0005",
    ...awa,
    pole: "SOLUTIONS_NUMERIQUES",
    serviceTitle: "Application de caisse pour une boutique",
    description: "Caisse sur tablette avec suivi du stock et paiement Wave.",
    region: "Dakar",
    proposalAmountFCFA: 600000,
    status: "ANNULE",
    clientDecision: "ACCEPTED",
    paymentStatus: "EN_ATTENTE",
    partnerCode: "PART-001",
    partnerName: "Teranga Digital SARL",
    cancelledAt: daysAgo(2),
    cancelReason: "Projet reporté à l'an prochain à la demande de la cliente.",
    publishedAt: daysAgo(15),
    createdAt: daysAgo(20),
  },
];

/** Compte supprimé : fiche gardée pour ses projets et ses commissions, contact effacé, SUSPENDU définitif. */
export const demoPartners = (): MockPartner[] => [
  {
    id: "PART-003",
    companyName: "PART-003",
    contactName: "Partenaire supprimé",
    phone: "",
    email: "",
    sector: "Énergie solaire",
    city: "Thiès",
    partnershipType: "Apporteur d'affaires",
    status: "SUSPENDU",
    validatedAt: daysAgo(200),
    anonymizedAt: daysAgo(12),
    createdAt: daysAgo(220),
  },
];

/** Projets d'origine devis de Teranga Digital : un en cours (devis à régler), un annulé avec son devis. */
export const demoPartnerProjects = (): MockPartnerProject[] => [
  {
    id: "PPRJ-004",
    partnerId: "PART-001",
    title: "Câblage réseau d'un cabinet comptable",
    clientName: "Awa Ndiaye",
    amountFCFA: 320000,
    commissionFCFA: 38400,
    status: "EN_COURS",
    devisId: "DEV-2026-0004",
    createdAt: daysAgo(6),
  },
  {
    id: "PPRJ-005",
    partnerId: "PART-001",
    title: "Application de caisse pour une boutique",
    clientName: "Awa Ndiaye",
    amountFCFA: 600000,
    commissionFCFA: 90000,
    status: "ANNULE",
    devisId: "DEV-2026-0005",
    cancelledAt: daysAgo(2),
    createdAt: daysAgo(15),
  },
];
