import React, { useCallback, useEffect, useState } from "react";
import { Button, Card, CardHeader } from "@/shared/ui";
import {
  academyCohortesApi,
  type DisponibiliteFormationDto,
  type EntreeAttenteDto,
  type GroupeDto,
  type ParticipantAdminDto,
  type PresenceLigneDto,
} from "@/services/api/endpoints/academyCohortes";
import { CapaciteTab } from "./cohortes/CapaciteTab";
import { GroupesTab } from "./cohortes/GroupesTab";
import { ParticipantsTab } from "./cohortes/ParticipantsTab";
import { AttenteTab, PresencesTab } from "./cohortes/AttentePresencesTab";

type SubTab = "capacite" | "groupes" | "participants" | "attente" | "presences";

export const AdminAcademyCohortesPanel: React.FC<{
  courses: any[];
  selectedCourseId: string;
  onSelectCourseId: (id: string) => void;
  notify: (tone: "success" | "error" | "info", message: string) => void;
}> = ({ courses, selectedCourseId, onSelectCourseId, notify }) => {
  const [subTab, setSubTab] = useState<SubTab>("capacite");
  const [loading, setLoading] = useState(false);
  const [dispo, setDispo] = useState<DisponibiliteFormationDto | null>(null);
  const [groupes, setGroupes] = useState<GroupeDto[]>([]);
  const [participants, setParticipants] = useState<ParticipantAdminDto[]>([]);
  const [attente, setAttente] = useState<EntreeAttenteDto[]>([]);
  const [presences, setPresences] = useState<PresenceLigneDto[]>([]);
  const [dateSeance, setDateSeance] = useState(() => new Date().toISOString().slice(0, 10));
  const [groupeFiltre, setGroupeFiltre] = useState("");
  const [capMax, setCapMax] = useState("");
  const [placesRes, setPlacesRes] = useState("0");
  const [ouvert, setOuvert] = useState(true);
  const [autoriserAttente, setAutoriserAttente] = useState(true);
  const [masquerPrix, setMasquerPrix] = useState(false);

  const courseId = selectedCourseId || (courses[0]?.id ? String(courses[0].id) : "");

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

  if (!courses.length) return null;

  const runAction = async (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => {
    const res = await fn();
    if (!res.ok) return notify("error", res.error || "Opération impossible.");
    notify("success", msg);
    void loadAll();
  };

  const exportCsv = () => {
    const header = ["Nom", "Statut", "Source", "Test", "Groupe", "Telephone", "Email", "Date"];
    const rows = participants.map((p) => [
      p.nomApprenant, p.statut, p.source, p.estTest ? "OUI" : "NON",
      p.groupeNom || "Non affecté", p.telephone || "", p.email || "", p.creeLe.slice(0, 10),
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `inscrits-${courseId.slice(0, 8)}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card padding="lg">
      <CardHeader
        title="Gestion avancée : Capacités, Groupes, Liste d'attente & Présences"
        action={
          <select value={courseId} onChange={(e) => onSelectCourseId(e.target.value)} className="rounded-xl border border-navy-200 bg-white px-3 py-1.5 text-sm font-medium text-navy-900">
            {courses.map((c) => (<option key={String(c.id)} value={String(c.id)}>{c.title ?? c.name}</option>))}
          </select>
        }
      />
      {dispo && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Capacité max", dispo.capaciteMax ?? "Illimitée", "bg-navy-50 text-navy-900"],
            ["Confirmés réels", dispo.confirmes, "bg-navy-50 text-navy-900"],
            ["Places réservées", dispo.placesReservees, "bg-gold-50 text-navy-900"],
            ["Places restantes", dispo.placesRestantes ?? "∞", "bg-emerald-50 text-emerald-700"],
            ["Liste d'attente", dispo.listeAttenteCount, "bg-amber-50 text-amber-800"],
          ].map(([label, val, cls]) => (
            <div key={String(label)} className={`rounded-xl p-3 ${cls}`}>
              <div className="text-xs text-ink-500">{label}</div>
              <div className="text-lg font-bold">{val}</div>
            </div>
          ))}
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2 border-b border-navy-100 pb-3">
        {(
          [
            ["capacite", "Capacités & Places"],
            ["groupes", `Groupes (${groupes.length})`],
            ["participants", `Participants (${participants.length})`],
            ["attente", `Liste d'attente (${attente.filter((a) => a.statut === "EN_ATTENTE").length})`],
            ["presences", "Présences"],
          ] as [SubTab, string][]
        ).map(([k, lbl]) => (
          <Button key={k} size="sm" variant={subTab === k ? "primary" : "outline"} onClick={() => setSubTab(k)}>{lbl}</Button>
        ))}
      </div>
      {loading && <p className="mb-3 text-xs text-ink-500">Actualisation…</p>}
      {subTab === "capacite" && (
        <CapaciteTab
          capMax={capMax} setCapMax={setCapMax} placesRes={placesRes} setPlacesRes={setPlacesRes}
          ouvert={ouvert} setOuvert={setOuvert} autoriserAttente={autoriserAttente} setAutoriserAttente={setAutoriserAttente}
          masquerPrix={masquerPrix} setMasquerPrix={setMasquerPrix}
          onSave={(e) => {
            e.preventDefault();
            void runAction(() => academyCohortesApi.admin.updateCapacity(courseId, {
              capaciteMax: capMax.trim() === "" ? null : Number(capMax),
              placesReservees: Number(placesRes || 0),
              inscriptionsOuvertes: ouvert, autoriserListeAttente: autoriserAttente, masquerPrix,
            }), "Capacité enregistrée.");
          }}
        />
      )}
      {subTab === "groupes" && (
        <GroupesTab
          groupes={groupes}
          onCreate={(b) => runAction(() => academyCohortesApi.admin.createGroup(courseId, b), "Groupe créé.")}
          onDelete={(id) => void runAction(() => academyCohortesApi.admin.deleteGroup(id), "Groupe supprimé.")}
        />
      )}
      {subTab === "participants" && (
        <ParticipantsTab
          participants={participants} groupes={groupes} onExportCsv={exportCsv}
          onAddManual={(b) => runAction(() => academyCohortesApi.admin.addManualParticipant(courseId, b), "Participant ajouté.")}
          onGenerateTest={(n, g) => void runAction(() => academyCohortesApi.admin.generateTestParticipants(courseId, { nombre: n, groupeId: g }), `${n} participants de test générés.`)}
          onPurgeTest={() => void runAction(() => academyCohortesApi.admin.purgeTestParticipants(courseId), "Données test supprimées.")}
          onTransfer={(inscId, grpId) => grpId && void runAction(() => academyCohortesApi.admin.assignEnrollmentGroup(inscId, grpId), "Participant transféré.")}
        />
      )}
      {subTab === "attente" && (
        <AttenteTab
          attente={attente} groupes={groupes}
          onAssign={(id, g) => void runAction(() => academyCohortesApi.admin.assignWaitlistToGroup(id, g), "Affecté au groupe.")}
          onRemove={(id) => void runAction(() => academyCohortesApi.admin.setWaitlistStatus(id, "RETIREE"), "Retiré de la liste.")}
        />
      )}
      {subTab === "presences" && (
        <PresencesTab
          presences={presences} groupes={groupes} dateSeance={dateSeance} setDateSeance={setDateSeance}
          groupeFiltre={groupeFiltre} setGroupeFiltre={setGroupeFiltre}
          onSetStatut={(id, st) => setPresences((prev) => prev.map((p) => (p.inscriptionId === id ? { ...p, statut: st } : p)))}
          onSave={() => {
            const lignes = presences.filter((p) => p.statut).map((p) => ({
              inscriptionId: p.inscriptionId, statut: p.statut!, remarque: p.remarque || undefined,
            }));
            if (!lignes.length) return notify("error", "Marquez au moins une présence.");
            void runAction(() => academyCohortesApi.admin.saveAttendance(courseId, {
              dateSeance, groupeId: groupeFiltre || undefined, lignes,
            }), "Présences enregistrées.");
          }}
        />
      )}
    </Card>
  );
};
