import React from "react";
import { Save } from "lucide-react";
import { Button } from "@/shared/ui";
import type { EntreeAttenteDto, GroupeDto, PresenceLigneDto } from "@/services/api/endpoints/academyCohortes";

export const AttenteTab: React.FC<{
  attente: EntreeAttenteDto[];
  groupes: GroupeDto[];
  onAssign: (attenteId: string, groupeId: string) => void;
  onRemove: (attenteId: string) => void;
}> = ({ attente, groupes, onAssign, onRemove }) => (
  <div className="space-y-2">
    {attente.length === 0 ? (
      <p className="text-sm text-ink-500">Aucune personne en liste d&apos;attente.</p>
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
                onChange={(e) => e.target.value && onAssign(a.id, e.target.value)}
                className="rounded-lg border border-navy-200 px-2.5 py-1 text-xs"
              >
                <option value="">Affecter au groupe…</option>
                {groupes.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nom}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="outline" onClick={() => onRemove(a.id)}>
                Retirer
              </Button>
            </div>
          )}
        </div>
      ))
    )}
  </div>
);

export const PresencesTab: React.FC<{
  presences: PresenceLigneDto[];
  groupes: GroupeDto[];
  dateSeance: string;
  setDateSeance: (v: string) => void;
  groupeFiltre: string;
  setGroupeFiltre: (v: string) => void;
  onSetStatut: (inscriptionId: string, statut: "PRESENT" | "ABSENT" | "RETARD") => void;
  onSave: () => void;
}> = ({ presences, groupes, dateSeance, setDateSeance, groupeFiltre, setGroupeFiltre, onSetStatut, onSave }) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <input
        type="date"
        value={dateSeance}
        onChange={(e) => setDateSeance(e.target.value)}
        className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
      />
      <select
        value={groupeFiltre}
        onChange={(e) => setGroupeFiltre(e.target.value)}
        className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
      >
        <option value="">Tous les groupes</option>
        {groupes.map((g) => (
          <option key={g.id} value={g.id}>
            {g.nom}
          </option>
        ))}
      </select>
      <Button size="sm" icon={<Save className="h-4 w-4" />} onClick={onSave}>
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
                  onClick={() => onSetStatut(p.inscriptionId, st)}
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
);
