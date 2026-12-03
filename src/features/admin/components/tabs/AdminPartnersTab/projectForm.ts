/**
 * Formulaire « Nouveau projet » d'un partenaire (admin) : champs du dialogue.
 * Validation : partnerProjectCreateSchema (contrat partenaires-v1), la même que celle du serveur.
 */
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { PARTNER_COMMISSION_TIERS } from "@/domains/partenaires";
import type { AdminField } from "../../AdminFormDialog";

const fcfa = (n: number) => n.toLocaleString("fr-FR");

/** « 10 % jusqu'à 100 000 FCFA, 12 % jusqu'à 500 000 FCFA, … 20 % au-delà de 1 000 000 FCFA » */
export const PARTNER_SCALE_TEXT = PARTNER_COMMISSION_TIERS.map((t, i) =>
  t.upTo === Infinity
    ? `${t.rate} % au-delà de ${fcfa(PARTNER_COMMISSION_TIERS[i - 1].upTo)} FCFA`
    : `${t.rate} % jusqu'à ${fcfa(t.upTo)} FCFA`,
).join(", ");

/** Seuls les partenaires VALIDE peuvent recevoir un projet. */
export function projectFields(partners: PartnerDTO[]): AdminField[] {
  return [
    {
      name: "partnerId",
      label: "Partenaire",
      type: "select",
      required: true,
      options: partners
        .filter((p) => p.status === "VALIDE")
        .map((p) => ({ value: p.id, label: `${p.companyName} (${p.id})` })),
    },
    { name: "title", label: "Intitulé du projet", required: true, placeholder: "Ex. Câblage réseau d'un siège" },
    { name: "clientName", label: "Client", required: true, placeholder: "Entreprise ou particulier" },
    { name: "amountFCFA", label: "Montant du projet (FCFA)", type: "number", required: true, min: 1 },
    {
      name: "commissionFCFA",
      label: "Commission du partenaire (FCFA)",
      type: "number",
      min: 0,
      hint: `Facultatif. Vide = barème : ${PARTNER_SCALE_TEXT}.`,
    },
  ];
}
