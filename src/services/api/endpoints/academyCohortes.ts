import { f, mapped, shape } from "../mappers/core";
import { request } from "../transport";
import { toAttendanceLine, toAvailability, toGroup, toParticipant, toWaitlistEntry } from "./academyCohortes.mappers";
import type {
  DisponibiliteFormationDto,
  EntreeAttenteDto,
  GroupeDto,
  ParticipantAdminDto,
  PresenceLigneDto,
} from "./academyCohortes.types";

export type {
  DisponibiliteFormationDto,
  EntreeAttenteDto,
  GroupeDto,
  ParticipantAdminDto,
  PresenceLigneDto,
} from "./academyCohortes.types";

const enc = (v: string) => encodeURIComponent(v);

export const academyCohortesApi = {
  getAvailability(courseId: string) {
    return mapped(request("GET", `/api/v1/academy/formations/${enc(courseId)}/disponibilite`), toAvailability);
  },
  joinWaitlist(courseId: string, body: { nomComplet: string; telephone: string; email?: string; note?: string }) {
    return mapped(
      request("POST", `/api/v1/academy/formations/${enc(courseId)}/liste-attente`, { body }),
      shape({ id: f.str(), message: f.str() }),
    );
  },
  admin: {
    getCapacity(courseId: string) {
      return mapped(request("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/capacite`), toAvailability);
    },
    updateCapacity(
      courseId: string,
      body: {
        capaciteMax?: number | null;
        placesReservees?: number;
        inscriptionsOuvertes?: boolean;
        autoriserListeAttente?: boolean;
        ouvreLe?: string | null;
        fermeLe?: string | null;
        masquerPrix?: boolean;
      },
    ) {
      return mapped(
        request("PUT", `/api/v1/academy/admin/formations/${enc(courseId)}/capacite`, { body }),
        toAvailability,
      );
    },
    listGroups(courseId: string) {
      return mapped(
        request("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/groupes`),
        shape({ groupes: f.list(toGroup) }),
      );
    },
    createGroup(
      courseId: string,
      body: { nom: string; capaciteMax?: number | null; formateurNom?: string; dateDebut?: string; statut?: string },
    ) {
      return mapped(
        request("POST", `/api/v1/academy/admin/formations/${enc(courseId)}/groupes`, { body }),
        shape({ groupe: f.obj(toGroup) }),
      );
    },
    updateGroup(
      groupId: string,
      body: { nom: string; capaciteMax?: number | null; formateurNom?: string; dateDebut?: string; statut?: string },
    ) {
      return mapped(
        request("PUT", `/api/v1/academy/admin/groupes/${enc(groupId)}`, { body }),
        shape({ groupe: f.obj(toGroup) }),
      );
    },
    deleteGroup(groupId: string) {
      return mapped(request("DELETE", `/api/v1/academy/admin/groupes/${enc(groupId)}`), shape({ deleted: f.bool() }));
    },
    assignEnrollmentGroup(inscriptionId: string, groupeId: string) {
      return mapped(
        request("POST", `/api/v1/academy/admin/inscriptions/${enc(inscriptionId)}/groupe`, { body: { groupeId } }),
        shape({ inscriptionId: f.str(), groupeId: f.str() }),
      );
    },
    listWaitlist(courseId: string) {
      return mapped(
        request("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/liste-attente`),
        shape({ listeAttente: f.list(toWaitlistEntry) }),
      );
    },
    assignWaitlistToGroup(attenteId: string, groupeId: string) {
      return mapped(
        request("POST", `/api/v1/academy/admin/liste-attente/${enc(attenteId)}/affecter`, { body: { groupeId } }),
        shape({ inscriptionId: f.str(), groupeId: f.str(), statut: f.str() }),
      );
    },
    setWaitlistStatus(attenteId: string, statut: "REFUSEE" | "RETIREE" | "EN_ATTENTE") {
      return mapped(
        request("POST", `/api/v1/academy/admin/liste-attente/${enc(attenteId)}/statut`, { body: { statut } }),
        shape({ statut: f.str() }),
      );
    },
    listParticipants(courseId: string) {
      return mapped(
        request("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/participants`),
        shape({ participants: f.list(toParticipant) }),
      );
    },
    addManualParticipant(
      courseId: string,
      body: {
        nomComplet: string;
        telephone?: string;
        email?: string;
        groupeId?: string;
        statutPaiement?: "GRATUIT" | "EN_ATTENTE" | "PAYE";
        noteAdmin?: string;
      },
    ) {
      return mapped(
        request("POST", `/api/v1/academy/admin/formations/${enc(courseId)}/inscriptions-manuelles`, { body }),
        shape({ inscriptionId: f.str() }),
      );
    },
    generateTestParticipants(courseId: string, body: { nombre: number; groupeId?: string }) {
      return mapped(
        request("POST", `/api/v1/academy/admin/formations/${enc(courseId)}/inscriptions-test`, { body }),
        shape({ created: f.num(), estTest: f.bool() }),
      );
    },
    purgeTestParticipants(courseId: string) {
      return mapped(
        request("DELETE", `/api/v1/academy/admin/formations/${enc(courseId)}/inscriptions-test`),
        shape({ deleted: f.num() }),
      );
    },
    getAttendance(courseId: string, params?: { dateSeance?: string; groupeId?: string }) {
      const qs = new URLSearchParams();
      if (params?.dateSeance) qs.set("dateSeance", params.dateSeance);
      if (params?.groupeId) qs.set("groupeId", params.groupeId);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      return mapped(
        request("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/presences${suffix}`),
        shape({ dateSeance: f.date(), lignes: f.list(toAttendanceLine) }),
      );
    },
    saveAttendance(
      courseId: string,
      body: {
        dateSeance: string;
        groupeId?: string;
        lignes: { inscriptionId: string; statut: "PRESENT" | "ABSENT" | "RETARD"; remarque?: string }[];
      },
    ) {
      return mapped(
        request("PUT", `/api/v1/academy/admin/formations/${enc(courseId)}/presences`, { body }),
        shape({ saved: f.num() }),
      );
    },
  },
};
