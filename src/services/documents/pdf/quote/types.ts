/** Devis officiel en PDF : données attendues par le générateur. */

export interface PDFQuoteData {
  id: string;
  reference?: string;
  pole: string;
  serviceTitle: string;
  description: string;
  region: string;
  budgetFCFA: number;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  status?: string;
  createdAt?: string;
  validityDays?: number;
  items?: { description: string; totalFCFA: number }[];
  infrastructureItems?: { description: string; totalFCFA: number | string }[];
}
