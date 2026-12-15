import React, { useMemo, useState } from "react";
import { useIsSuperAdmin } from "@/shared/shell";
import { Plus, Target, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, SearchBar, Select, DataTable } from "@/shared/ui";
import { useProspectTrash } from "./useProspectTrash";
import type { AdminActionResult } from "../../../types";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { PROSPECT_STATUSES } from "../../../../constants/program";
import { prospectColumns } from "./columns";
import { ProspectPriorCheck } from "./ProspectPriorCheck";

interface AdminProspectsTabProps {
  prospects: AmbassadorProspectDTO[];
  isLoading: boolean;
  onCreate: () => void;
  onChangeStatus: (id: string, status: string) => void;
  onDeleteProspect: (id: string, confirmationPin: string) => Promise<AdminActionResult>;
}

/** Pipeline des prospects du réseau : vérification d'antériorité, filtre, changement d'étape. */
export const AdminProspectsTab: React.FC<AdminProspectsTabProps> = ({
  prospects,
  isLoading,
  onCreate,
  onChangeStatus,
  onDeleteProspect,
}) => {
  const [status, setStatus] = useState("");
  // Création et changement d'étape d'un prospect : pas de permission d'équipe dans le contrat (super-administrateur)
  const canManage = useIsSuperAdmin();
  const [query, setQuery] = useState("");
  const { moveToTrash, bulkMoveToTrash, confirmDialog, noticeEl } = useProspectTrash(onDeleteProspect);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prospects
      .filter((p) => !status || p.status === status)
      .filter(
        (p) =>
          !q ||
          [p.companyName, p.contactName, p.phone, p.ambassadorName, p.ambassadorCode, p.sector, p.id].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [prospects, status, query]);

  return (
    <div className="space-y-5">
      {noticeEl}
      <ProspectPriorCheck prospects={prospects} />

      <Card>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Select
              aria-label="Filtrer par étape"
              options={[
                { value: "", label: `Toutes les étapes (${prospects.length})` },
                ...PROSPECT_STATUSES.map((s) => ({
                  value: s.value,
                  label: `${s.label} (${prospects.filter((p) => p.status === s.value).length})`,
                })),
              ]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="sm:w-60"
            />
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Client, ambassadeur, secteur…"
              className="sm:w-72"
            />
          </div>
          {canManage && (
            <Button variant="secondary" onClick={onCreate} icon={<Plus className="h-4 w-4" />} className="shrink-0">
              Nouveau prospect
            </Button>
          )}
        </div>

        <DataTable
          frame="inset"
          label="Prospects du réseau"
          rows={rows}
          rowKey={(p) => p.id}
          columns={prospectColumns(onChangeStatus, !canManage)}
          bulkActions={
            canManage
              ? [
                  {
                    label: "Mettre dans la corbeille",
                    icon: <Trash2 className="h-4 w-4" />,
                    tone: "danger",
                    onClick: bulkMoveToTrash,
                  },
                ]
              : undefined
          }
          actions={
            canManage
              ? [
                  {
                    label: "Mettre dans la corbeille",
                    icon: <Target className="h-4 w-4" />,
                    tone: "danger",
                    onClick: moveToTrash,
                  },
                ]
              : []
          }
          empty={
            <EmptyState
              icon={<Target className="h-5 w-5" />}
              title={
                isLoading
                  ? "Chargement…"
                  : prospects.length
                    ? "Aucun prospect ne correspond"
                    : "Aucun prospect dans le réseau"
              }
              text={
                isLoading
                  ? undefined
                  : prospects.length
                    ? "Modifiez le filtre ou la recherche."
                    : "Les prospects déclarés par les ambassadeurs apparaîtront ici."
              }
            />
          }
        />
      </Card>
      {confirmDialog}
    </div>
  );
};
