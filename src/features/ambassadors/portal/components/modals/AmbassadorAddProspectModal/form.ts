import type { AmbassadorProspectDTO } from "@/services/api/contracts";

export interface AmbassadorAddProspectModalProps {
  open: boolean;
  /** Prospect à modifier (sinon : déclaration). */
  prospect?: AmbassadorProspectDTO | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export const EMPTY = {
  companyName: "",
  contactName: "",
  phone: "",
  email: "",
  sector: "Entreprises",
  city: "Dakar",
  clientNeed: "",
  estimatedBudgetFCFA: "",
  notes: "",
};
export type Form = typeof EMPTY;

export const fromProspect = (p: AmbassadorProspectDTO): Form => ({
  companyName: p.companyName || "",
  contactName: p.contactName || "",
  phone: p.phone || "",
  email: p.email || "",
  sector: p.sector || "Entreprises",
  city: p.city || "",
  clientNeed: p.clientNeed || "",
  estimatedBudgetFCFA: p.estimatedBudgetFCFA ? String(p.estimatedBudgetFCFA) : "",
  notes: p.notes || "",
});
