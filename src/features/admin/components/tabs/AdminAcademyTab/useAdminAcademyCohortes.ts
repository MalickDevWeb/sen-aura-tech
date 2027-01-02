import { useCallback, useEffect, useState } from "react";
import {
  academyCohortesApi,
  type DisponibiliteFormationDto,
  type EntreeAttenteDto,
  type GroupeDto,
  type ParticipantAdminDto,
  type PresenceLigneDto,
} from "@/services/api/endpoints/academyCohortes";

export function useAdminAcademyCohortes(courseId: string, dateSeance: string, groupeFiltre: string) {
  const [loading, setLoading] = useState(false);
  const [dispo, setDispo] = useState<DisponibiliteFormationDto | null>(null);
  const [groupes, setGroupes] = useState<GroupeDto[]>([]);
  const [participants, setParticipants] = useState<ParticipantAdminDto[]>([]);
  const [attente, setAttente] = useState<EntreeAttenteDto[]>([]);
  const [presences, setPresences] = useState<PresenceLigneDto[]>([]);
  const [capMax, setCapMax] = useState("");
  const [placesRes, setPlacesRes] = useState("0");
  const [ouvert, setOuvert] = useState(true);
  const [autoriserAttente, setAutoriserAttente] = useState(true);
  const [masquerPrix, setMasquerPrix] = useState(false);

  const loadAll = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    const [rCap, rGrp, rPart, rAtt, rPres] = await Promise.all([
      academyCohortesApi.admin.getCapacity(courseId),
      academyCohortesApi.admin.listGroups(courseId),
      academyCohortesApi.admin.listParticipants(courseId),
      academyCohortesApi.admin.listWaitlist(courseId),
      academyCohortesApi.admin.getAttendance(courseId, { dateSeance, groupeId: groupeFiltre || undefined }),
    ]);
    setLoading(false);
    if (rCap.ok && rCap.data) {
      setDispo(rCap.data);
      setCapMax(rCap.data.capaciteMax != null ? String(rCap.data.capaciteMax) : "");
      setPlacesRes(String(rCap.data.placesReservees ?? 0));
      setOuvert(rCap.data.inscriptionsOuvertes);
      setAutoriserAttente(rCap.data.autoriserListeAttente);
      setMasquerPrix(rCap.data.masquerPrix);
    }
    if (rGrp.ok && rGrp.data?.groupes) setGroupes(rGrp.data.groupes);
    if (rPart.ok && rPart.data?.participants) setParticipants(rPart.data.participants);
    if (rAtt.ok && rAtt.data?.listeAttente) setAttente(rAtt.data.listeAttente);
    if (rPres.ok && rPres.data?.lignes) setPresences(rPres.data.lignes);
  }, [courseId, dateSeance, groupeFiltre]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return {
    loading,
    dispo,
    groupes,
    participants,
    attente,
    presences,
    setPresences,
    capMax,
    setCapMax,
    placesRes,
    setPlacesRes,
    ouvert,
    setOuvert,
    autoriserAttente,
    setAutoriserAttente,
    masquerPrix,
    setMasquerPrix,
    loadAll,
  };
}
