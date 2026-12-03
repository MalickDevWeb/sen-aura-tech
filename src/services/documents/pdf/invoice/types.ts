/** Facture officielle en PDF : données attendues par le générateur. */
import type { DocumentContextType } from "../../invoiceContext";

export interface PDFInvoiceItem {
  description: string;
  quantity?: number;
  unitPriceFCFA?: number;
  totalFCFA: number;
}

export interface PDFInvoiceData {
  invoiceNumber?: string;
  transactionRef?: string;
  issueDate?: string;
  paymentStatus?: "PAYEE" | "EN_ATTENTE" | "ANNULEE" | string;
  documentType?: DocumentContextType | string;
  sellerInfo?: {
    companyName?: string;
    tagline?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    ninea?: string;
    rccm?: string;
  };
  clientInfo: {
    name: string;
    phone?: string;
    email?: string;
    address?: string;
  };
  items: PDFInvoiceItem[];
  subtotalFCFA?: number;
  vatRate?: number;
  vatFCFA?: number;
  totalFCFA: number;
  totalEUR?: number;
  totalUSD?: number;
  paymentMethod?: string;
  notes?: string;
}
