import type { AdminTrashItemDTO } from "@/services/api/contract/domains/admin";

export const ENTITY_LABEL: Record<AdminTrashItemDTO["entityType"], string> = {
  USER: "Compte",
  PARTNER: "Partenaire",
  PROSPECT: "Prospect ambassadeur",
  AMBASSADOR: "Candidature ambassadeur",
  PRODUCT: "Produit",
  COURSE: "Formation",
  QUOTE: "Devis",
};
