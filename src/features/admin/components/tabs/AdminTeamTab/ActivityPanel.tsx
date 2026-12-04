/**
 * Équipe → Activité : journal d'audit filtré par membre (GET /api/admin/audit-log?actorId=…), avec le rôle au titre
 * duquel chaque action a été faite.
 */
import React, { useEffect, useState } from "react";
import { History } from "lucide-react";
import { adminApi } from "@/services/api/endpoints/admin";
import type { AuditEntryDTO } from "@/services/api/contract/domains/admin";
import { DataTable, Notice, Select } from "@/shared/ui";
import { auditColumns } from "../AdminLogsTab/columns";
import { shortDate } from "./labels";
import type { TeamData } from "./useTeamData";

export const ActivityPanel: React.FC<{ data: TeamData }> = ({ data }) => {
  const [actorId, setActorId] = useState("");
  const [entries, setEntries] = useState<AuditEntryDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const memberId = actorId || data.members[0]?.userId || "";
  const member = data.members.find((m) => m.userId === memberId);

  useEffect(() => {
    if (!memberId) return;
    let alive = true;
    setLoading(true);
    void adminApi.auditLog({ actorId: memberId, limit: 200 }).then((res) => {
      if (!alive) return;
      setEntries(res.ok && res.data ? res.data.entries : []);
      setError(res.ok ? null : res.error || "Journal indisponible.");
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [memberId]);

  if (!data.members.length)
    return <Notice tone="info">L'activité apparaîtra ici dès qu'une personne aura reçu un rôle.</Notice>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Select
          className="min-w-[16rem]"
          label="Membre"
          value={memberId}
          options={data.members.map((m) => ({ value: m.userId, label: m.fullName }))}
          onChange={(e) => setActorId(e.target.value)}
        />
        {member && (
          <p className="text-[13px] text-ink-600">
            Dernière action au titre d'un rôle : {member.lastActivityAt ? shortDate(member.lastActivityAt) : "aucune"}
          </p>
        )}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <DataTable
        label={`Activité de ${member?.fullName ?? "ce membre"}`}
        rows={entries}
        rowKey={(e) => e.id}
        columns={auditColumns}
        loading={loading && !entries.length}
        pageSize={10}
        filters={[
          { id: "ALL", label: "Tout" },
          { id: "TEAM", label: "Au titre d'un rôle", match: (e) => !!e.teamRole },
        ]}
        empty={{
          icon: <History className="h-5 w-5" />,
          title: "Aucune action",
          text: "Rien n'a encore été journalisé pour ce membre.",
        }}
      />
    </div>
  );
};
