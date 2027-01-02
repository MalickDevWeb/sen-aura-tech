import React, { useState } from "react";
import { Download, FlaskConical, Trash2, UserPlus } from "lucide-react";
import { Badge, Button } from "@/shared/ui";
import type { GroupeDto, ParticipantAdminDto } from "@/services/api/endpoints/academyCohortes";

export const ParticipantsTab: React.FC<{
  participants: ParticipantAdminDto[];
  groupes: GroupeDto[];
  onAddManual: (b: {
    nomComplet: string;
    telephone?: string;
    email?: string;
    groupeId?: string;
    statutPaiement: "GRATUIT" | "EN_ATTENTE" | "PAYE";
  }) => Promise<void>;
  onGenerateTest: (n: number, groupeId?: string) => void;
  onPurgeTest: () => void;
  onTransfer: (inscriptionId: string, groupeId: string) => void;
  onExportCsv: () => void;
}> = ({ participants, groupes, onAddManual, onGenerateTest, onPurgeTest, onTransfer, onExportCsv }) => {
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");
  const [email, setEmail] = useState("");
  const [groupe, setGroupe] = useState("");
  const [paiement, setPaiement] = useState<"GRATUIT" | "EN_ATTENTE" | "PAYE">("PAYE");
  const [testCount, setTestCount] = useState("10");

  const submitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAddManual({
      nomComplet: nom.trim(),
      telephone: tel.trim() || undefined,
      email: email.trim() || undefined,
      groupeId: groupe || undefined,
      statutPaiement: paiement,
    });
    setNom("");
    setTel("");
    setEmail("");
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={submitManual} className="space-y-2 rounded-xl border border-navy-100 p-3">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <UserPlus className="h-4 w-4" /> Ajout manuel réel
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Nom complet *"
              className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
            />
            <input
              value={tel}
              onChange={(e) => setTel(e.target.value)}
              placeholder="Téléphone"
              className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
            />
            <select
              value={paiement}
              onChange={(e) => setPaiement(e.target.value as any)}
              className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm"
            >
              <option value="PAYE">Payé</option>
              <option value="EN_ATTENTE">En attente</option>
              <option value="GRATUIT">Gratuit</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={groupe}
              onChange={(e) => setGroupe(e.target.value)}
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
              Ajouter l&apos;inscrit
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
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onGenerateTest(Math.min(50, Math.max(1, Number(testCount || 10))), groupe || undefined)}
            >
              Générer des tests
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={onPurgeTest}
            >
              Purger les tests
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Download className="h-4 w-4" />}
              onClick={onExportCsv}
            >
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
                  <Badge tone={p.statut === "PAYE" || p.statut === "GRATUIT" ? "success" : "warning"}>{p.statut}</Badge>
                </td>
                <td className="px-3 py-2">
                  <Badge tone={p.estTest ? "warning" : "info"}>{p.estTest ? "TEST" : p.source}</Badge>
                </td>
                <td className="px-3 py-2 text-xs text-navy-800">{p.groupeNom || "Non affecté"}</td>
                <td className="px-3 py-2">
                  <select
                    value={p.groupeId || ""}
                    onChange={(e) => onTransfer(p.inscriptionId, e.target.value)}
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
  );
};
