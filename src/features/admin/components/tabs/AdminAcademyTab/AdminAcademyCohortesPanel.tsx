import React, { useCallback, useEffect, useState } from "react";
import { Download, FlaskConical, Plus, Save, Trash2, UserPlus, Users } from "lucide-react";
import { Badge, Button, Card, CardHeader } from "@/shared/ui";
import {
  academyCohortesApi,
  type DisponibiliteFormationDto,
  type EntreeAttenteDto,
  type GroupeDto,
  type ParticipantAdminDto,
  type PresenceLigneDto,
} from "@/services/api/endpoints/academyCohortes";

type SubTab = "capacite" | "groupes" | "participants" | "attente" | "presences";

interface AdminAcademyCohortesPanelProps {
  courses: any[];
  selectedCourseId: string;
  onSelectCourseId: (id: string) => void;
  notify: (tone: "success" | "error" | "info", message: string) => void;
}

export const AdminAcademyCohortesPanel: React.FC<AdminAcademyCohortesPanelProps> = ({
  courses,
  selectedCourseId,
  onSelectCourseId,
  notify,
}) => {
  const [subTab, setSubTab] = useState<SubTab>("capacite");
  const [loading, setLoading] = useState(false);
  const [dispo, setDispo] = useState<DisponibiliteFormationDto | null>(null);
  const [groupes, setGroupes] = useState<GroupeDto[]>([]);
  const [participants, setParticipants] = useState<ParticipantAdminDto[]>([]);
  const [attente, setAttente] = useState<EntreeAttenteDto[]>([]);
  const [presences, setPresences] = useState<PresenceLigneDto[]>([]);
  const [dateSeance, setDateSeance] = useState(() => new Date().toISOString().slice(0, 10));
  const [groupeFiltrePresence, setGroupeFiltrePresence] = useState("");

  // Champs formulaire capacité
  const [capMax, setCapMax] = useState("");
  const [placesRes, setPlacesRes] = useState("0");
  const [ouvert, setOuvert] = useState(true);
  const [autoriserAttente, setAutoriserAttente] = useState(true);
  const [masquerPrix, setMasquerPrix] = useState(false);

  // Champs nouveau groupe
  const [newGroupeNom, setNewGroupeNom] = useState("");
  const [newGroupeCap, setNewGroupeCap] = useState("30");
  const [newGroupeDate, setNewGroupeDate] = useState("");
  const [newGroupeFormateur, setNewGroupeFormateur] = useState("");

  // Champs ajout manuel
  const [manNom, setManNom] = useState("");
  const [manTel, setManTel] = useState("");
  const [manEmail, setManEmail] = useState("");
  const [manGroupe, setManGroupe] = useState("");
  const [manPaiement, setManPaiement] = useState<"GRATUIT" | "EN_ATTENTE" | "PAYE">("PAYE");
  const [testCount, setTestCount] = useState("10");

  const courseId = selectedCourseId || (courses[0]?.id ? String(courses[0].id) : "");

  const loadAll = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    const [rCap, rGrp, rPart, rAtt, rPres] = await Promise.all([
      academyCohortesApi.admin.getCapacity(courseId),
      academyCohortesApi.admin.listGroups(courseId),
      academyCohortesApi.admin.listParticipants(courseId),
      academyCohortesApi.admin.listWaitlist(courseId),
      academyCohortesApi.admin.getAttendance(courseId, {
        dateSeance,
        groupeId: groupeFiltrePresence || undefined,
      }),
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
  }, [courseId, dateSeance, groupeFiltrePresence]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!courses.length) return null;

  const saveCapacite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await academyCohortesApi.admin.updateCapacity(courseId, {
      capaciteMax: capMax.trim() === "" ? null : Number(capMax),
      placesReservees: Number(placesRes || 0),
      inscriptionsOuvertes: ouvert,
      autoriserListeAttente: autoriserAttente,
      masquerPrix,
    });
    if (!res.ok) return notify("error", res.error || "Erreur lors de la sauvegarde.");
    notify("success", "Capacité et réglages d'inscription enregistrés.");
    void loadAll();
  };

  const createGroupe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupeNom.trim()) return notify("error", "Le nom du groupe est requis.");
    const res = await academyCohortesApi.admin.createGroup(courseId, {
      nom: newGroupeNom.trim(),
      capaciteMax: newGroupeCap.trim() ? Number(newGroupeCap) : null,
      dateDebut: newGroupeDate.trim() || undefined,
      formateurNom: newGroupeFormateur.trim() || undefined,
    });
    if (!res.ok) return notify("error", res.error || "Création impossible.");
    setNewGroupeNom("");
    setNewGroupeDate("");
    setNewGroupeFormateur("");
    notify("success", "Groupe créé.");
    void loadAll();
  };

  const deleteGroupe = async (id: string) => {
    const res = await academyCohortesApi.admin.deleteGroup(id);
    if (!res.ok) return notify("error", res.error || "Suppression impossible.");
    notify("success", "Groupe supprimé.");
    void loadAll();
  };

  const transfererParticipant = async (inscriptionId: string, groupeId: string) => {
    if (!groupeId) return;
    const res = await academyCohortesApi.admin.assignEnrollmentGroup(inscriptionId, groupeId);
    if (!res.ok) return notify("error", res.error || "Transfert impossible.");
    notify("success", "Participant affecté au groupe (inscription conservée).");
    void loadAll();
  };

  const ajouterManuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manNom.trim().length < 2) return notify("error", "Nom complet requis.");
    const res = await academyCohortesApi.admin.addManualParticipant(courseId, {
      nomComplet: manNom.trim(),
      telephone: manTel.trim() || undefined,
      email: manEmail.trim() || undefined,
      groupeId: manGroupe || undefined,
      statutPaiement: manPaiement,
    });
    if (!res.ok) return notify("error", res.error || "Ajout impossible.");
    setManNom("");
    setManTel("");
    setManEmail("");
    notify("success", "Participant réel ajouté manuellement.");
    void loadAll();
  };

  const genererTests = async () => {
    const n = Math.min(50, Math.max(1, Number(testCount || 10)));
    const res = await academyCohortesApi.admin.generateTestParticipants(courseId, {
      nombre: n,
      groupeId: manGroupe || undefined,
    });
    if (!res.ok) return notify("error", res.error || "Génération impossible.");
    notify("success", `${n} participants de test générés (exclus des compteurs publics).`);
    void loadAll();
  };

  const purgerTests = async () => {
    const res = await academyCohortesApi.admin.purgeTestParticipants(courseId);
    if (!res.ok) return notify("error", res.error || "Suppression impossible.");
    notify("success", "Données de test supprimées.");
    void loadAll();
  };

  const affecterAttente = async (attenteId: string, groupeId: string) => {
    if (!groupeId) return notify("error", "Choisissez un groupe d'abord.");
    const res = await academyCohortesApi.admin.assignWaitlistToGroup(attenteId, groupeId);
    if (!res.ok) return notify("error", res.error || "Affectation impossible.");
    notify("success", "Participant affecté au groupe.");
    void loadAll();
  };

  const refuserAttente = async (attenteId: string) => {
    const res = await academyCohortesApi.admin.setWaitlistStatus(attenteId, "RETIREE");
    if (!res.ok) return notify("error", res.error || "Action impossible.");
    notify("info", "Demande retirée de la liste d'attente.");
    void loadAll();
  };

  const setPresenceLigne = (inscriptionId: string, statut: "PRESENT" | "ABSENT" | "RETARD") => {
    setPresences((prev) =>
      prev.map((p) => (p.inscriptionId === inscriptionId ? { ...p, statut } : p)),
    );
  };

  const savePresences = async () => {
    const valides = presences.filter((p) => p.statut);
    if (!valides.length) return notify("error", "Marquez au moins une présence.");
    const res = await academyCohortesApi.admin.saveAttendance(courseId, {
      dateSeance,
      groupeId: groupeFiltrePresence || undefined,
      lignes: valides.map((p) => ({
        inscriptionId: p.inscriptionId,
        statut: p.statut!,
        remarque: p.remarque || undefined,
      })),
    });
    if (!res.ok) return notify("error", res.error || "Enregistrement impossible.");
    notify("success", `Feuille de présence enregistrée (${valides.length} lignes).`);
  };

  const exportCsv = () => {
    const header = ["Nom", "Statut", "Source", "Test", "Groupe", "Telephone", "Email", "Date"];
    const rows = participants.map((p) => [
      p.nomApprenant,
      p.statut,
      p.source,
      p.estTest ? "OUI" : "NON",
      p.groupeNom || "Non affecté",
      p.telephone || "",
      p.email || "",
      p.creeLe.slice(0, 10),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inscrits-formation-${courseId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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

      {dispo && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl bg-navy-50 p-3">
            <div className="text-xs text-ink-500">Capacité max</div>
            <div className="text-lg font-bold text-navy-900">{dispo.capaciteMax ?? "Illimitée"}</div>
          </div>
          <div className="rounded-xl bg-navy-50 p-3">
            <div className="text-xs text-ink-500">Confirmés réels</div>
            <div className="text-lg font-bold text-navy-900">{dispo.confirmes}</div>
          </div>
          <div className="rounded-xl bg-gold-50 p-3">
            <div className="text-xs text-ink-500">Places réservées</div>
            <div className="text-lg font-bold text-navy-900">{dispo.placesReservees}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <div className="text-xs text-ink-500">Places restantes</div>
            <div className="text-lg font-bold text-emerald-700">{dispo.placesRestantes ?? "∞"}</div>
          </div>
          <div className="rounded-xl bg-amber-50 p-3">
            <div className="text-xs text-ink-500">Liste d'attente</div>
            <div className="text-lg font-bold text-amber-800">{dispo.listeAttenteCount}</div>
          </div>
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
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={subTab === key ? "primary" : "outline"}
            onClick={() => setSubTab(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {loading && <p className="mb-3 text-xs text-ink-500">Actualisation…</p>}

      {subTab === "capacite" && (
        <form onSubmit={saveCapacite} className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-semibold text-navy-900">Capacité maximale (vide = illimité)</span>
            <input
              type="number"
              min={1}
              value={capMax}
              onChange={(e) => setCapMax(e.target.value)}
              placeholder="Ex : 30"
              className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="font-semibold text-navy-900">Places réservées (distinctes des confirmés)</span>
            <input
              type="number"
              min={0}
              value={placesRes}
              onChange={(e) => setPlacesRes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
            <input type="checkbox" checked={ouvert} onChange={(e) => setOuvert(e.target.checked)} />
            Inscriptions ouvertes
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
            <input
              type="checkbox"
              checked={autoriserAttente}
              onChange={(e) => setAutoriserAttente(e.target.checked)}
            />
            Autoriser la liste d'attente quand complet
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
            <input type="checkbox" checked={masquerPrix} onChange={(e) => setMasquerPrix(e.target.checked)} />
            Masquer le prix sur la fiche publique
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" size="sm" icon={<Save className="h-4 w-4" />}>
              Enregistrer les capacités
            </Button>
          </div>
        </form>
      )}

      {subTab === "groupes" && (
        <div className="space-y-4">
          <form onSubmit={createGroupe} className="grid gap-3 rounded-xl bg-navy-50/70 p-3 sm:grid-cols-5">
            <input
              value={newGroupeNom}
              onChange={(e) => setNewGroupeNom(e.target.value)}
              placeholder="Nom (ex. Groupe 1)"
              className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              type="number"
              min={1}
              value={newGroupeCap}
              onChange={(e) => setNewGroupeCap(e.target.value)}
              placeholder="Capacité (30)"
              className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              value={newGroupeDate}
              onChange={(e) => setNewGroupeDate(e.target.value)}
              placeholder="Session (Janvier 2027)"
              className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              value={newGroupeFormateur}
              onChange={(e) => setNewGroupeFormateur(e.target.value)}
              placeholder="Formateur assigné"
              className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
            />
            <Button type="submit" size="sm" icon={<Plus className="h-4 w-4" />}>
              Créer le groupe
            </Button>
          </form>

          <div className="grid gap-3 sm:grid-cols-3">
            {groupes.map((g) => (
              <div key={g.id} className="rounded-xl border border-navy-100 bg-white p-3.5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-navy-900">{g.nom}</div>
                    <div className="text-xs text-ink-500">
                      {g.dateDebut || "Date à définir"} {g.formateurNom ? `· ${g.formateurNom}` : ""}
                    </div>
                  </div>
                  <Badge tone={g.statut === "COMPLET" ? "warning" : "info"}>{g.statut}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="font-semibold text-navy-800">
                    {g.inscritsCount} / {g.capaciteMax ?? "∞"} inscrits
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteGroupe(g.id)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "participants" && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={ajouterManuel} className="space-y-2 rounded-xl border border-navy-100 p-3">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <UserPlus className="h-4 w-4" /> Ajout manuel réel
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={manNom}
                  onChange={(e) => setManNom(e.target.value)}
                  placeholder="Nom complet *"
                  className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
                />
                <input
                  value={manTel}
                  onChange={(e) => setManTel(e.target.value)}
                  placeholder="Téléphone"
                  className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
                />
                <input
                  value={manEmail}
                  onChange={(e) => setManEmail(e.target.value)}
                  placeholder="E-mail"
                  className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
                />
                <select
                  value={manPaiement}
                  onChange={(e) => setManPaiement(e.target.value as any)}
                  className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
                >
                  <option value="PAYE">Payé</option>
                  <option value="EN_ATTENTE">En attente</option>
                  <option value="GRATUIT">Gratuit</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={manGroupe}
                  onChange={(e) => setManGroupe(e.target.value)}
                  className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
                >
                  <option value="">Sans groupe</option>
                  {groupes.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nom}
                    </option>
                  ))}
                </select>
                <Button type="submit" size="sm">
                  Ajouter l'inscrit
                </Button>
              </div>
            </form>

            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <FlaskConical className="h-4 w-4" /> Données de test (jamais affichées au public)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={testCount}
                  onChange={(e) => setTestCount(e.target.value)}
                  className="w-20 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <Button type="button" size="sm" variant="outline" onClick={genererTests}>
                  Générer des tests
                </Button>
                <Button type="button" size="sm" variant="outline" icon={<Trash2 className="h-4 w-4" />} onClick={purgerTests}>
                  Purger les tests
                </Button>
                <Button type="button" size="sm" variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
                  Exporter CSV
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-navy-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-900 text-white">
                <tr>
                  <th className="px-3 py-2">Participant</th>
                  <th className="px-3 py-2">Statut</th>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2">Groupe</th>
                  <th className="px-3 py-2">Transférer vers</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.inscriptionId} className="border-t border-navy-100">
                    <td className="px-3 py-2">
                      <div className="font-semibold text-navy-900">{p.nomApprenant}</div>
                      <div className="text-xs text-ink-500">{p.telephone || p.email || ""}</div>
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={p.statut === "PAYE" || p.statut === "GRATUIT" ? "success" : "warning"}>
                        {p.statut}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={p.estTest ? "warning" : "info"}>{p.estTest ? "TEST" : p.source}</Badge>
                    </td>
                    <td className="px-3 py-2 text-xs text-navy-800">{p.groupeNom || "Non affecté"}</td>
                    <td className="px-3 py-2">
                      <select
                        value={p.groupeId || ""}
                        onChange={(e) => transfererParticipant(p.inscriptionId, e.target.value)}
                        className="rounded-lg border border-navy-200 px-2 py-1 text-xs"
                      >
                        <option value="">Choisir un groupe…</option>
                        {groupes.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.nom}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "attente" && (
        <div className="space-y-2">
          {attente.length === 0 ? (
            <p className="text-sm text-ink-500">Aucune personne en liste d'attente.</p>
          ) : (
            attente.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 p-3"
              >
                <div>
                  <div className="font-semibold text-navy-900">
                    #{a.position} — {a.nomComplet}
                  </div>
                  <div className="text-xs text-ink-500">
                    {a.telephone} {a.email ? `· ${a.email}` : ""} · Statut : {a.statut}
                  </div>
                </div>
                {a.statut === "EN_ATTENTE" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) void affecterAttente(a.id, e.target.value);
                      }}
                      className="rounded-lg border border-navy-200 px-2.5 py-1 text-xs"
                    >
                      <option value="">Affecter au groupe…</option>
                      {groupes.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.nom}
                        </option>
                      ))}
                    </select>
                    <Button size="sm" variant="outline" onClick={() => refuserAttente(a.id)}>
                      Retirer
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === "presences" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              value={dateSeance}
              onChange={(e) => setDateSeance(e.target.value)}
              className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
            />
            <select
              value={groupeFiltrePresence}
              onChange={(e) => setGroupeFiltrePresence(e.target.value)}
              className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
            >
              <option value="">Tous les groupes</option>
              {groupes.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nom}
                </option>
              ))}
            </select>
            <Button size="sm" icon={<Save className="h-4 w-4" />} onClick={savePresences}>
              Enregistrer les présences
            </Button>
          </div>

          {presences.length === 0 ? (
            <p className="text-sm text-ink-500">Aucun participant actif à pointer.</p>
          ) : (
            <div className="space-y-2">
              {presences.map((p) => (
                <div
                  key={p.inscriptionId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy-100 p-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-navy-900">{p.nomApprenant}</div>
                    <div className="text-xs text-ink-500">{p.groupeNom || "Sans groupe"}</div>
                  </div>
                  <div className="flex gap-1.5">
                    {(["PRESENT", "ABSENT", "RETARD"] as const).map((st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={p.statut === st ? "primary" : "outline"}
                        onClick={() => setPresenceLigne(p.inscriptionId, st)}
                      >
                        {st === "PRESENT" ? "Présent" : st === "ABSENT" ? "Absent" : "Retard"}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
