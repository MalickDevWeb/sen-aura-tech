/**
 * Formulaire « Publier une mission » (admin) : champs du dialogue et valeurs reprises d'un devis accepté.
 * Validation : missionPublishSchema (contrat prestations-v1), la même que celle du serveur.
 */
import type { ProfessionalDTO } from "@/services/api/contracts";
import type { QuoteDTO } from "@/services/api/contract/domains/quotes";
import { PRO_CATEGORIES } from "@/services/api/contract/domains/workspace";
import type { AdminField, AdminFormValues } from "../../AdminFormDialog";

/** AAAA-MM-JJ de demain (date d'intervention proposée par défaut). */
export function tomorrow(): string {
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** `fromQuote` : mission issue d'un devis déjà payé par le client → pas de prix client (forcé à 0 par le serveur). */
export function missionFields(
  providers: ProfessionalDTO[],
  fromQuote = false,
  categories: readonly string[] = PRO_CATEGORIES,
): AdminField[] {
  return [
    {
      name: "category",
      label: "Spécialité",
      type: "select",
      required: true,
      options: categories.map((c) => ({ value: c, label: c })),
    },
    {
      name: "proId",
      label: "Prestataire destinataire",
      type: "select",
      hint: "Facultatif : sans destinataire, la mission est proposée à tous les prestataires de la spécialité.",
      options: [
        { value: "", label: "Ouverte à toute la spécialité" },
        ...providers.map((p) => ({ value: p.id, label: `${p.fullName} — ${p.category}` })),
      ],
    },
    { name: "title", label: "Intitulé", required: true, placeholder: "Ex. Installation de 4 caméras IP" },
    { name: "clientName", label: "Nom du client", required: true },
    { name: "clientPhone", label: "Téléphone du client", type: "tel", required: true },
    { name: "region", label: "Région", required: true, placeholder: "Ex. Dakar" },
    { name: "address", label: "Adresse d'intervention", required: true, placeholder: "Quartier, rue, repère" },
    { name: "rewardFCFA", label: "Rémunération du prestataire (FCFA)", type: "number", required: true, min: 0 },
    ...(fromQuote
      ? []
      : [
          {
            name: "clientPriceFCFA",
            label: "Prix client (FCFA)",
            type: "number",
            min: 0,
            hint: "Montant à encaisser auprès du client à la fin de la mission. 0 ou vide : rien à encaisser.",
          } satisfies AdminField,
        ]),
    { name: "scheduledDate", label: "Date d'intervention", type: "date", required: true },
    { name: "description", label: "Description du besoin", type: "textarea", required: true },
  ];
}

/** Valeurs de départ : vides, ou reprises du devis accepté choisi (l'admin complète spécialité, montant, date). */
export function missionInitial(quote?: QuoteDTO): AdminFormValues {
  const base: AdminFormValues = { scheduledDate: tomorrow() };
  if (!quote) return base;
  return {
    ...base,
    title: quote.serviceTitle || "",
    clientName: quote.userName || "",
    clientPhone: (quote.userPhone || "").replace(/^\+?221\s*/, ""),
    region: quote.region || "",
    address: quote.region || "",
    description: quote.description || "",
  };
}

/** Libellé d'un devis accepté dans la liste « Partir d'un devis ». */
export const quoteOptionLabel = (q: QuoteDTO) => `${q.id} — ${q.serviceTitle} (${q.userName})`;
