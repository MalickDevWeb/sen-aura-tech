/** Facture officielle : formes des données, vendeur et client par défaut, libellés, style d impression. */
import { type SystemConfig } from "@/config/system-config";
import { getSession } from "@/shared/shell";
import { DocumentContextType } from "@/services/documents/invoiceContext";

export interface InvoiceItem {
  description: string;
  quantity?: number;
  unitPriceFCFA?: number;
  totalFCFA: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  transactionRef: string;
  issueDate: string;
  paymentStatus: "PAYEE" | "EN_ATTENTE" | "ANNULEE";
  documentType?: DocumentContextType | string;
  sellerInfo: {
    companyName: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    ninea: string;
    rccm: string;
  };
  clientInfo: {
    name: string;
    phone: string;
    email?: string;
    address?: string;
  };
  items: InvoiceItem[];
  subtotalFCFA: number;
  vatRate: number;
  vatFCFA: number;
  totalFCFA: number;
  totalEUR: number;
  totalUSD: number;
  paymentMethod: string;
  notes?: string;
  verificationUrl?: string;
}

export interface OfficialInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialInvoice?: Partial<InvoiceData>;
  /** Facture enregistrée à reprendre telle quelle (GET /api/v1/documents/factures/:numero) */
  invoiceNumber?: string;
  currency?: "FCFA" | "EUR";
}

/** Vendeur : informations des réglages (Paramètres → Informations légales / Contacts). Rien d'inventé : vide = non affiché. */
/** NINEA / RCCM : toujours ceux des réglages s'ils sont renseignés (jamais une valeur d'exemple). */
export function legalIds(c: SystemConfig, fromDoc?: Partial<InvoiceData["sellerInfo"]>) {
  return { ninea: c.legal?.ninea || fromDoc?.ninea || "", rccm: c.legal?.rccm || fromDoc?.rccm || "" };
}

export function sellerFromConfig(c: SystemConfig): InvoiceData["sellerInfo"] {
  return {
    companyName: [c.legal?.companyName || c.branding?.name || "SEN AURA TECH", c.legal?.legalForm]
      .filter(Boolean)
      .join(" "),
    tagline: c.branding?.tagline || "",
    address: c.legal?.headOffice || c.contacts?.address || "",
    phone: c.contacts?.whatsapp || c.contacts?.phone || "",
    email: c.contacts?.email || "",
    website: "www.senauratech.com",
    ninea: c.legal?.ninea || "",
    rccm: c.legal?.rccm || "",
  };
}

export const STATUS_KEY: Record<string, string> = { PAYEE: "PAID", EN_ATTENTE: "PENDING", ANNULEE: "CANCELLED" };
export const PAYMENT_LABELS: Record<string, string> = {
  PAYEE: "Payée",
  EN_ATTENTE: "En attente de paiement",
  ANNULEE: "Annulée",
};
export const PAYMENT_METHODS: Record<string, string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  OM: "Orange Money",
  FREE_MONEY: "Free Money",
  CASH: "Espèces",
  VIREMENT: "Virement bancaire",
};

/** Impression : seul le document est imprimé, sans la fenêtre ni le site derrière. */
export const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #printable-invoice, #printable-invoice * { visibility: visible !important; }
  #printable-invoice { position: absolute; inset: 0 auto auto 0; width: 100% !important; border: 0 !important; box-shadow: none !important; }
  [data-fit-outer] { height: auto !important; overflow: visible !important; }
  [data-fit-inner] { transform: none !important; width: 100% !important; }
}`;

export function userClientInfo(): InvoiceData["clientInfo"] {
  const u = getSession().user;
  return {
    name: u?.fullName || "Client",
    phone: u?.phone || "",
    email: u?.email || undefined,
    address: u?.region ? `${u.region}, Sénégal` : undefined,
  };
}
