import { f, mapper } from "../mappers/core";
import type {
  DisponibiliteFormationDto,
  EntreeAttenteDto,
  GroupeDto,
  ParticipantAdminDto,
  PresenceLigneDto,
} from "./academyCohortes.types";

export const toGroup = mapper<GroupeDto>({
  id: f.str(),
  formationId: f.str(),
  nom: f.str(),
  capaciteMax: f.orNull(f.optNum()),
  formateurId: f.orNull(f.optStr()),
  formateurNom: f.orNull(f.optStr()),
  dateDebut: f.orNull(f.optDate()),
  statut: f.strAs<GroupeDto["statut"]>(),
  inscritsCount: f.num(),
  creeLe: f.date(),
});
export const toAvailability = mapper<DisponibiliteFormationDto>({
  formationId: f.str(),
  capaciteMax: f.orNull(f.optNum()),
  placesReservees: f.num(),
  confirmes: f.num(),
  placesOccupees: f.num(),
  placesRestantes: f.orNull(f.optNum()),
  inscriptionsOuvertes: f.bool(),
  autoriserListeAttente: f.bool(),
  ouvreLe: f.orNull(f.optDate()),
  fermeLe: f.orNull(f.optDate()),
  masquerPrix: f.bool(),
  complet: f.bool(),
  inscriptionPossible: f.bool(),
  listeAttenteCount: f.num(),
  groupes: f.list(toGroup),
});
export const toWaitlistEntry = mapper<EntreeAttenteDto>({
  id: f.str(),
  formationId: f.str(),
  position: f.num(),
  nomComplet: f.str(),
  telephone: f.str(),
  email: f.orNull(f.optStr()),
  note: f.orNull(f.optStr()),
  statut: f.strAs<EntreeAttenteDto["statut"]>(),
  groupeAffecteId: f.orNull(f.optStr()),
  creeLe: f.date(),
});
export const toParticipant = mapper<ParticipantAdminDto>({
  inscriptionId: f.str(),
  formationId: f.str(),
  nomApprenant: f.str(),
  statut: f.str(),
  montant: f.num(),
  progression: f.num(),
  source: f.strAs<ParticipantAdminDto["source"]>(),
  estTest: f.bool(),
  telephone: f.orNull(f.optStr()),
  email: f.orNull(f.optStr()),
  noteAdmin: f.orNull(f.optStr()),
  groupeId: f.orNull(f.optStr()),
  groupeNom: f.orNull(f.optStr()),
  creeLe: f.date(),
});
export const toAttendanceLine = mapper<PresenceLigneDto>({
  inscriptionId: f.str(),
  nomApprenant: f.str(),
  groupeId: f.orNull(f.optStr()),
  groupeNom: f.orNull(f.optStr()),
  statut: f.orNull(f.optOneOf(["PRESENT", "ABSENT", "RETARD"] as const)),
  remarque: f.orNull(f.optStr()),
});
