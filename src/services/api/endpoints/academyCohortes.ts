import { request } from "../transport";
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
    return request<DisponibiliteFormationDto>("GET", `/api/v1/academy/formations/${enc(courseId)}/disponibilite`);
  },
  joinWaitlist(courseId: string, body: { nomComplet: string; telephone: string; email?: string; note?: string }) {
    return request<{ id: string; message: string }>(
      "POST",
      `/api/v1/academy/formations/${enc(courseId)}/liste-attente`,
      { body },
    );
  },
  admin: {
    getCapacity(courseId: string) {
      return request<DisponibiliteFormationDto>("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/capacite`);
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
      return request<DisponibiliteFormationDto>("PUT", `/api/v1/academy/admin/formations/${enc(courseId)}/capacite`, {
        body,
      });
    },
    listGroups(courseId: string) {
      return request<{ groupes: GroupeDto[] }>("GET", `/api/v1/academy/admin/formations/${enc(courseId)}/groupes`);
    },
    createGroup(
      courseId: string,
      body: { nom: string; capaciteMax?: number | null; formateurNom?: string; dateDebut?: string; statut?: string },
    ) {
      return request<{ groupe: GroupeDto }>("POST", `/api/v1/academy/admin/formations/${enc(courseId)}/groupes`, {
        body,
      });
    },
    updateGroup(
      groupId: string,
      body: { nom: string; capaciteMax?: number | null; formateurNom?: string; dateDebut?: string; statut?: string },
    ) {
      return request<{ groupe: GroupeDto }>("PUT", `/api/v1/academy/admin/groupes/${enc(groupId)}`, { body });
    },
    deleteGroup(groupId: string) {
      return request<{ deleted: boolean }>("DELETE", `/api/v1/academy/admin/groupes/${enc(groupId)}`);
    },
    assignEnrollmentGroup(inscriptionId: string, groupeId: string) {
      return request<{ inscriptionId: string; groupeId: string }>(
        "POST",
        `/api/v1/academy/admin/inscriptions/${enc(inscriptionId)}/groupe`,
        { body: { groupeId } },
      );
    },
    listWaitlist(courseId: string) {
      return request<{ listeAttente: EntreeAttenteDto[] }>(
        "GET",
        `/api/v1/academy/admin/formations/${enc(courseId)}/liste-attente`,
      );
    },
    assignWaitlistToGroup(attenteId: string, groupeId: string) {
      return request<{ inscriptionId: string; groupeId: string; statut: string }>(
        "POST",
        `/api/v1/academy/admin/liste-attente/${enc(attenteId)}/affecter`,
        { body: { groupeId } },
      );
    },
    setWaitlistStatus(attenteId: string, statut: "REFUSEE" | "RETIREE" | "EN_ATTENTE") {
      return request<{ statut: string }>("POST", `/api/v1/academy/admin/liste-attente/${enc(attenteId)}/statut`, {
        body: { statut },
      });
    },
    listParticipants(courseId: string) {
      return request<{ participants: ParticipantAdminDto[] }>(
        "GET",
        `/api/v1/academy/admin/formations/${enc(courseId)}/participants`,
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
      return request<{ inscriptionId: string }>(
        "POST",
        `/api/v1/academy/admin/formations/${enc(courseId)}/inscriptions-manuelles`,
        { body },
      );
    },
    generateTestParticipants(courseId: string, body: { nombre: number; groupeId?: string }) {
      return request<{ created: number; estTest: boolean }>(
        "POST",
        `/api/v1/academy/admin/formations/${enc(courseId)}/inscriptions-test`,
        { body },
      );
    },
    purgeTestParticipants(courseId: string) {
      return request<{ deleted: number }>(
        "DELETE",
        `/api/v1/academy/admin/formations/${enc(courseId)}/inscriptions-test`,
      );
    },
    getAttendance(courseId: string, params?: { dateSeance?: string; groupeId?: string }) {
      const qs = new URLSearchParams();
      if (params?.dateSeance) qs.set("dateSeance", params.dateSeance);
      if (params?.groupeId) qs.set("groupeId", params.groupeId);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      return request<{ dateSeance: string; lignes: PresenceLigneDto[] }>(
        "GET",
        `/api/v1/academy/admin/formations/${enc(courseId)}/presences${suffix}`,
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
      return request<{ saved: number }>("PUT", `/api/v1/academy/admin/formations/${enc(courseId)}/presences`, {
        body,
      });
    },
  },
};
