import React, { useState } from "react";
import { Button, Card, CardHeader } from "@/shared/ui";
import { academyCohortesApi } from "@/services/api/endpoints/academyCohortes";
import { CapaciteTab } from "./cohortes/CapaciteTab";
import { GroupesTab } from "./cohortes/GroupesTab";
import { ParticipantsTab } from "./cohortes/ParticipantsTab";
import { AttenteTab, PresencesTab } from "./cohortes/AttentePresencesTab";
import { CohortesSummary } from "./CohortesSummary";
import { exportParticipantsCsv } from "./exportParticipantsCsv";
import { useAdminAcademyCohortes } from "./useAdminAcademyCohortes";

type SubTab = "capacite" | "groupes" | "participants" | "attente" | "presences";

export const AdminAcademyCohortesPanel: React.FC<{
  courses: any[];
  selectedCourseId: string;
  onSelectCourseId: (id: string) => void;
  notify: (tone: "success" | "error" | "info", message: string) => void;
}> = ({ courses, selectedCourseId, onSelectCourseId, notify }) => {
  const [subTab, setSubTab] = useState<SubTab>("capacite");
  const [dateSeance, setDateSeance] = useState(() => new Date().toISOString().slice(0, 10));
  const [groupeFiltre, setGroupeFiltre] = useState("");
  const courseId = selectedCourseId || (courses[0]?.id ? String(courses[0].id) : "");
  const {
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
  } = useAdminAcademyCohortes(courseId, dateSeance, groupeFiltre);

  if (!courses.length) return null;

  const runAction = async (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => {
    const res = await fn();
    if (!res.ok) return notify("error", res.error || "Opération impossible.");
    notify("success", msg);
    void loadAll();
  };

  return (
    <Card padding="lg">
      <CardHeader
        title="Gestion avancée : Capacités, Groupes, Liste d'attente & Présences"
        action={
          <select
            value={courseId}
            onChange={(e) => onSelectCourseId(e.target.value)}
            className="rounded-xl border border-navy-200 bg-white px-3 py-1.5 text-sm font-medium text-navy-900"
          >
            {courses.map((c) => (
              <option key={String(c.id)} value={String(c.id)}>
                {c.title ?? c.name}
              </option>
            ))}
          </select>
        }
      />
      {dispo && <CohortesSummary dispo={dispo} />}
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
          <Button key={k} size="sm" variant={subTab === k ? "primary" : "outline"} onClick={() => setSubTab(k)}>
            {lbl}
          </Button>
        ))}
      </div>
      {loading && <p className="mb-3 text-xs text-ink-500">Actualisation…</p>}
      {subTab === "capacite" && (
        <CapaciteTab
          capMax={capMax}
          setCapMax={setCapMax}
          placesRes={placesRes}
          setPlacesRes={setPlacesRes}
          ouvert={ouvert}
          setOuvert={setOuvert}
          autoriserAttente={autoriserAttente}
          setAutoriserAttente={setAutoriserAttente}
          masquerPrix={masquerPrix}
          setMasquerPrix={setMasquerPrix}
          onSave={(e) => {
            e.preventDefault();
            void runAction(
              () =>
                academyCohortesApi.admin.updateCapacity(courseId, {
                  capaciteMax: capMax.trim() === "" ? null : Number(capMax),
                  placesReservees: Number(placesRes || 0),
                  inscriptionsOuvertes: ouvert,
                  autoriserListeAttente: autoriserAttente,
                  masquerPrix,
                }),
              "Capacité enregistrée.",
            );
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
          participants={participants}
          groupes={groupes}
          onExportCsv={() => exportParticipantsCsv(participants, courseId)}
          onAddManual={(b) =>
            runAction(() => academyCohortesApi.admin.addManualParticipant(courseId, b), "Participant ajouté.")
          }
          onGenerateTest={(n, g) =>
            void runAction(
              () => academyCohortesApi.admin.generateTestParticipants(courseId, { nombre: n, groupeId: g }),
              `${n} participants de test générés.`,
            )
          }
          onPurgeTest={() =>
            void runAction(() => academyCohortesApi.admin.purgeTestParticipants(courseId), "Données test supprimées.")
          }
          onTransfer={(inscId, grpId) =>
            grpId &&
            void runAction(
              () => academyCohortesApi.admin.assignEnrollmentGroup(inscId, grpId),
              "Participant transféré.",
            )
          }
        />
      )}
      {subTab === "attente" && (
        <AttenteTab
          attente={attente}
          groupes={groupes}
          onAssign={(id, g) =>
            void runAction(() => academyCohortesApi.admin.assignWaitlistToGroup(id, g), "Affecté au groupe.")
          }
          onRemove={(id) =>
            void runAction(() => academyCohortesApi.admin.setWaitlistStatus(id, "RETIREE"), "Retiré de la liste.")
          }
        />
      )}
      {subTab === "presences" && (
        <PresencesTab
          presences={presences}
          groupes={groupes}
          dateSeance={dateSeance}
          setDateSeance={setDateSeance}
          groupeFiltre={groupeFiltre}
          setGroupeFiltre={setGroupeFiltre}
          onSetStatut={(id, st) =>
            setPresences((prev) => prev.map((p) => (p.inscriptionId === id ? { ...p, statut: st } : p)))
          }
          onSave={() => {
            const lignes = presences
              .filter((p) => p.statut)
              .map((p) => ({
                inscriptionId: p.inscriptionId,
                statut: p.statut!,
                remarque: p.remarque || undefined,
              }));
            if (!lignes.length) return notify("error", "Marquez au moins une présence.");
            void runAction(
              () =>
                academyCohortesApi.admin.saveAttendance(courseId, {
                  dateSeance,
                  groupeId: groupeFiltre || undefined,
                  lignes,
                }),
              "Présences enregistrées.",
            );
          }}
        />
      )}
    </Card>
  );
};
