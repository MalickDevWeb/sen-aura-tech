/**
 * Props communes de l'espace Super Admin (AdminDashboard → onglets).
 * Une seule définition, partagée par tous les onglets admin.
 */
import type { ConfirmConfig } from "@/shared/components/ActionConfirmModal";
import type { QuoteRequestDTO } from "@/services/api/contracts";

export interface AdminDashboardProps {
  askPrompt: (
    title: string,
    message: string,
    placeholder?: string,
    defaultValue?: string,
  ) => Promise<string | undefined>;
  adminProducts?: any[];
  setAdminProducts?: (p: any[]) => void;
  productSearch?: string;
  setProductSearch?: (s: string) => void;
  setFormateurCourses?: (courses: any[]) => void;
  setFormateurStudents?: (students: any[]) => void;
  setSelectedCertStudent?: (student: any) => void;
  setSelectedCoursePreview?: (course: any) => void;
  issuedCertificates?: any[];
  setIssuedCertificates?: (certs: any[]) => void;
  vendeurProducts?: any[];
  setVendeurProducts?: (products: any[]) => void;
  setSelectedVendorProductForMedia?: (product: any) => void;
  setVendeurOrders?: (orders: any[]) => void;
  adminOrders?: any[];
  setAdminOrders?: (orders: any[]) => void;
  onOpenAuthModal?: () => void;
  adminTab: string;
  setAdminTab: (tab: string) => void;
  /** Espace « Équipe » : console réduite aux droits délégués du membre (bandeau, onglets permis). */
  teamMode?: boolean;
  onNavigate?: (view: string) => void;
  currency: "FCFA" | "EUR";
  /** Conservé pour les onglets non migrés (ambassadeurs, paramètres). */
  setConfirmConfig: (config: ConfirmConfig | any) => void;
  adminUsers: any[];
  setAdminUsers: (users: any[]) => void;
  adminPros: any[];
  setAdminPros: (pros: any[]) => void;
  adminQuotes: QuoteRequestDTO[];
  setAdminQuotes: (quotes: QuoteRequestDTO[]) => void;
  isRoleActive: (role: string) => boolean;
  formateurCourses: any[];
  formateurStudents: any[];
  formateurBalance: number;
  vendeurOrders: any[];
  setAdminQuoteFilter: (filter: string) => void;
  adminQuoteFilter: string;
  setSelectedQuoteForProposal: (quote: QuoteRequestDTO | null) => void;
  selectedQuoteForProposal: QuoteRequestDTO | null;
  setProRoleActivations: (activations: any) => void;
  setUserSearch: (search: string) => void;
  userSearch: string;
  setUserRoleFilter: (filter: string) => void;
  userRoleFilter: string;
  setProSearch: (search: string) => void;
  proSearch: string;
  setProApprovalFilter?: (filter: string) => void;
  proApprovalFilter?: string;
  adminApplications?: any[];
  setAdminApplications?: (apps: any[]) => void;
  adminPayments?: any[];
  adminSettings?: any;
  setAdminSettings?: (settings: any) => void;
}

/** Horodatage numérique sûr (0 si absent ou invalide). */
export const toTime = (v?: string | number | Date | null): number => {
  if (!v) return 0;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/** Libellés FR des rôles / types de profil. */
export const ROLE_LABELS: Record<string, string> = {
  CLIENT: "Client",
  PROFESSIONAL: "Prestataire pro",
  FORMATEUR: "Formateur",
  VENDEUR: "Vendeur",
  AMBASSADOR: "Ambassadeur",
  ADMIN: "Administrateur",
};

export const ROLE_OPTIONS = ["CLIENT", "PROFESSIONAL", "FORMATEUR", "VENDEUR", "AMBASSADOR", "ADMIN"].map((value) => ({
  value,
  label: ROLE_LABELS[value],
}));

/** Statut de compte normalisé (les API renvoient « Actif », « ACTIF », « ACTIVE »…). */
export const isActiveStatus = (s?: string) =>
  ["ACTIF", "ACTIVE", "ACTIVÉ", "VALIDE"].includes(
    String(s || "")
      .trim()
      .toUpperCase(),
  );
