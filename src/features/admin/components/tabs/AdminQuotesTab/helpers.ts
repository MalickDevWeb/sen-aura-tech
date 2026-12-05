/** Devis (admin) : champs de création, filtres de statut, lien WhatsApp et PDF d'un devis. */
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { checkQuoteReview } from "@/domains/devis";
import { openQuoteDocument } from "@/features/documents";
import { POLE_LABELS } from "@/shared/utils/format";
import type { AdminField } from "../../AdminFormDialog";
import { quoteProposalMessage, whatsappLink } from "@/services/notifications";

/** Noms de champs = ceux de `quoteSubmitSchema` (validation identique au serveur). */
export const NEW_QUOTE_FIELDS: AdminField[] = [
  {
    name: "serviceTitle",
    label: "Intitulé du projet",
    required: true,
    placeholder: "Ex. Audit de l'infrastructure réseau",
  },
  {
    name: "pole",
    label: "Pôle",
    type: "select",
    options: Object.entries(POLE_LABELS).map(([value, label]) => ({ value, label })),
  },
  { name: "userName", label: "Nom du client (contact)", required: true, placeholder: "Ex. Awa Ndiaye" },
  { name: "userPhone", label: "Téléphone du client", type: "tel", required: true },
  { name: "userEmail", label: "E-mail du client", type: "email", hint: "Facultatif" },
  { name: "budgetFCFA", label: "Budget estimé (FCFA)", type: "number", min: 0 },
  { name: "region", label: "Région", required: true, placeholder: "Ex. Dakar" },
  {
    name: "description",
    label: "Description du besoin",
    type: "textarea",
    required: true,
    hint: "10 caractères minimum",
  },
];

export const isPending = (q: QuoteRequestDTO) => q.status === "EN_ATTENTE" || q.status === "EN_ETUDE";
/** « Mettre en étude » : seulement pour une demande encore en attente (règle du domaine Devis). */
export const canStartReview = (q: QuoteRequestDTO) => checkQuoteReview(q.status) === null;
export const isValidated = (q: QuoteRequestDTO) => q.status === "VALIDE" || (q.status as string) === "Validé";

/** WhatsApp du client : « votre devis est prêt » quand la proposition attend sa réponse, sinon un simple contact. */
export const waLink = (q: QuoteRequestDTO) =>
  whatsappLink(
    String(q.userPhone || ""),
    q.status === "PROPOSITION_ENVOYEE"
      ? quoteProposalMessage(q.userName, q.id)
      : `Bonjour ${q.userName}, SEN AURA TECH vous contacte à propos de votre devis ${q.id} (${q.serviceTitle}).`,
  );

export const downloadPdf = (q: QuoteRequestDTO) =>
  openQuoteDocument({
    id: q.id,
    reference: q.id,
    pole: q.pole,
    serviceTitle: q.serviceTitle,
    description: q.description,
    region: q.region || "",
    budgetFCFA: q.proposalAmountFCFA || q.budgetFCFA || 0,
    userName: q.userName,
    userPhone: q.userPhone,
    userEmail: q.userEmail,
    status: q.status,
    createdAt: q.publishedAt || q.createdAt,
    validUntil: q.validUntil,
    items: q.items?.map((it) => ({ description: it.description, totalFCFA: it.totalFCFA })),
  });

/** Bouton « Prévenir sur WhatsApp » après la publication d'une proposition (JSX : fichier voisin). */
export { quoteNotifyButton } from "./quoteNotify";
