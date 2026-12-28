export interface GroupeDto {
  id: string;
  formationId: string;
  nom: string;
  capaciteMax: number | null;
  formateurId: string | null;
  formateurNom: string | null;
  dateDebut: string | null;
  statut: "OUVERT" | "COMPLET" | "A_VENIR" | "FERME" | string;
  inscritsCount: number;
  creeLe: string;
}

export interface DisponibiliteFormationDto {
  formationId: string;
  capaciteMax: number | null;
  placesReservees: number;
  confirmes: number;
  placesOccupees: number;
  placesRestantes: number | null;
  inscriptionsOuvertes: boolean;
  autoriserListeAttente: boolean;
  ouvreLe: string | null;
  fermeLe: string | null;
  masquerPrix: boolean;
  complet: boolean;
  inscriptionPossible: boolean;
  listeAttenteCount: number;
  groupes: GroupeDto[];
}

export interface EntreeAttenteDto {
  id: string;
  formationId: string;
  position: number;
  nomComplet: string;
  telephone: string;
  email: string | null;
  note: string | null;
  statut: "EN_ATTENTE" | "AFFECTEE" | "REFUSEE" | "RETIREE" | string;
  groupeAffecteId: string | null;
  creeLe: string;
}

export interface ParticipantAdminDto {
  inscriptionId: string;
  formationId: string;
  nomApprenant: string;
  statut: string;
  montant: number;
  progression: number;
  source: "FORMULAIRE" | "AJOUT_MANUEL" | "IMPORT_ADMIN" | "TEST" | string;
  estTest: boolean;
  telephone: string | null;
  email: string | null;
  noteAdmin: string | null;
  groupeId: string | null;
  groupeNom: string | null;
  creeLe: string;
}

export interface PresenceLigneDto {
  inscriptionId: string;
  nomApprenant: string;
  groupeId: string | null;
  groupeNom: string | null;
  statut: "PRESENT" | "ABSENT" | "RETARD" | null;
  remarque: string | null;
}
