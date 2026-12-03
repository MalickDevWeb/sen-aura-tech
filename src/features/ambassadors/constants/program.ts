/**
 * Règles et référentiels du Programme Ambassadeurs — source unique pour la page publique,
 * l'espace ambassadeur et l'administration.
 */

/** Barème de commission selon le montant du projet signé (FCFA). */
export const COMMISSION_TIERS = [
  { min: 0, max: 500_000, rate: 10, label: "Moins de 500 000 FCFA" },
  { min: 500_000, max: 1_500_000, rate: 12, label: "500 000 à 1,5 M FCFA" },
  { min: 1_500_000, max: 3_000_000, rate: 15, label: "1,5 M à 3 M FCFA" },
  { min: 3_000_000, max: Infinity, rate: 20, label: "3 M FCFA et plus" },
] as const;

export function commissionFor(amountFcfa: number) {
  const tier = [...COMMISSION_TIERS].reverse().find((t) => amountFcfa >= t.min) ?? COMMISSION_TIERS[0];
  return { ratePercent: tier.rate, amountFcfa: Math.round((amountFcfa * tier.rate) / 100) };
}

/** Paliers attribués par l'administration à la validation d'une candidature. */
export const AMBASSADOR_TIERS = [
  { value: "BRONZE", label: "Bronze", rate: 10 },
  { value: "SILVER", label: "Argent", rate: 12 },
  { value: "GOLD", label: "Or", rate: 15 },
  { value: "ELITE", label: "Élite", rate: 20 },
] as const;

/** Étapes d'un prospect, dans l'ordre du pipeline. */
export const PROSPECT_STATUSES = [
  { value: "NOUVEAU", label: "Nouveau" },
  { value: "CONTACTE", label: "Contacté" },
  { value: "PROPOSITION_ENVOYEE", label: "Proposition envoyée" },
  { value: "NEGOCIATION", label: "Négociation" },
  { value: "PROJET_SIGNE", label: "Projet signé" },
  { value: "PAYE", label: "Payé" },
  { value: "PERDU", label: "Perdu" },
];

/** Prospects encore « en cours » (ni signés, ni perdus). */
export const OPEN_PROSPECT_STATUSES = ["NOUVEAU", "CONTACTE", "PROPOSITION_ENVOYEE", "NEGOCIATION"];
export const SIGNED_PROSPECT_STATUSES = ["PROJET_SIGNE", "PAYE"];

export const COMMISSION_STATUSES = [
  { value: "EN_ATTENTE_PAIEMENT_CLIENT", label: "En attente client" },
  { value: "COMMISSION_VALIDEE", label: "Validée" },
  { value: "PAIEMENT_DEMANDE", label: "Retrait demandé" },
  { value: "PAYE", label: "Payée" },
  { value: "ANNULEE", label: "Annulée" },
];

export const APPLICATION_STATUSES = [
  { value: "EN_ATTENTE", label: "En attente" },
  { value: "VALIDE", label: "Validée" },
  { value: "REFUSE", label: "Refusée" },
  { value: "COMPLEMENT_DEMANDE", label: "Complément demandé" },
  { value: "REJETE", label: "Rejetée" },
  { value: "SUSPENDU", label: "Suspendu" },
];

/** Secteurs dans lesquels un candidat déclare avoir des contacts. */
export const CONTACT_DOMAINS = [
  { id: "Entreprises", label: "Entreprises, PME & ETI" },
  { id: "Commerces", label: "Commerces & boutiques" },
  { id: "Écoles", label: "Écoles & universités" },
  { id: "Associations", label: "Associations & groupements" },
  { id: "ONG", label: "ONG & organismes internationaux" },
  { id: "Institutions", label: "Institutions & collectivités" },
  { id: "Immobilier", label: "Immobilier & promotion" },
  { id: "Froid & climatisation", label: "Froid & climatisation" },
  { id: "Électricité", label: "Électricité & énergie solaire" },
  { id: "Industrie", label: "Industrie & chantiers" },
  { id: "Tourisme", label: "Tourisme & hôtellerie" },
  { id: "Autre", label: "Autre domaine" },
];

/** Secteurs proposés à la déclaration d'un prospect. */
export const PROSPECT_SECTORS = [
  { value: "Entreprises", label: "Entreprises / PME" },
  { value: "Commerces", label: "Commerces & boutiques" },
  { value: "Écoles", label: "Écoles & universités" },
  { value: "Associations", label: "Associations & ONG" },
  { value: "Immobilier", label: "Immobilier & BTP" },
  { value: "Froid & Climatisation", label: "Froid & climatisation" },
  { value: "Santé", label: "Santé & cliniques" },
  { value: "Hôtellerie & Tourisme", label: "Hôtellerie & tourisme" },
  { value: "Industrie", label: "Industrie" },
  { value: "Autre", label: "Autre secteur" },
];

export const PAYOUT_METHODS = [
  { value: "WAVE", label: "Wave" },
  { value: "ORANGE_MONEY", label: "Orange Money" },
  { value: "VIREMENT", label: "Virement bancaire" },
];

export const COUNTRIES = [
  { value: "Sénégal", label: "Sénégal" },
  { value: "Côte d'Ivoire", label: "Côte d'Ivoire" },
  { value: "Mali", label: "Mali" },
  { value: "Guinée", label: "Guinée" },
  { value: "Mauritanie", label: "Mauritanie" },
  { value: "Gambie", label: "Gambie" },
  { value: "France", label: "France" },
  { value: "Autre", label: "Autre pays" },
];

/** Libellé lisible d'un statut (prospect, commission, candidature, retrait). */
export function statusLabel(status: string): string {
  const all = [...PROSPECT_STATUSES, ...COMMISSION_STATUSES, ...APPLICATION_STATUSES];
  return all.find((s) => s.value === status)?.label ?? status;
}

export const sumBy = <T>(items: T[], pick: (item: T) => number | undefined) =>
  items.reduce((s, i) => s + (Number(pick(i)) || 0), 0);
