import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Badge, Button } from "@/shared/ui";
import type { GroupeDto } from "@/services/api/endpoints/academyCohortes";

export const GroupesTab: React.FC<{
  groupes: GroupeDto[];
  onCreate: (b: {
    nom: string;
    capaciteMax: number | null;
    dateDebut?: string;
    formateurNom?: string;
  }) => Promise<void>;
  onDelete: (id: string) => void;
}> = ({ groupes, onCreate, onDelete }) => {
  const [nom, setNom] = useState("");
  const [cap, setCap] = useState("30");
  const [dateDebut, setDateDebut] = useState("");
  const [formateurNom, setFormateurNom] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreate({
      nom: nom.trim(),
      capaciteMax: cap.trim() ? Number(cap) : null,
      dateDebut: dateDebut.trim() || undefined,
      formateurNom: formateurNom.trim() || undefined,
    });
    setNom("");
    setDateDebut("");
    setFormateurNom("");
  };

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="grid gap-3 rounded-xl bg-navy-50/70 p-3 sm:grid-cols-5">
        <input
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder="Nom (ex. Groupe 1)"
          className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
        />
        <input
          type="number"
          min={1}
          value={cap}
          onChange={(e) => setCap(e.target.value)}
          placeholder="Capacité (30)"
          className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
        />
        <input
          value={dateDebut}
          onChange={(e) => setDateDebut(e.target.value)}
          placeholder="Session (Janvier 2027)"
          className="rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-sm"
        />
        <input
          value={formateurNom}
          onChange={(e) => setFormateurNom(e.target.value)}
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
              <button type="button" onClick={() => onDelete(g.id)} className="text-xs text-red-600 hover:underline">
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
