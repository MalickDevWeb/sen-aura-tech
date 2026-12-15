import React, { useMemo, useState } from "react";
import { Plus, Target, Trash2 } from "lucide-react";
import { Button, Card, Chips, EmptyState, SearchBar, DataTable } from "@/shared/ui";
import { AmbassadorProspectDTO } from "@/services/api/contracts";
import { OPEN_PROSPECT_STATUSES, SIGNED_PROSPECT_STATUSES } from "../../../constants/program";
import { prospectColumns } from "./prospectColumns";

type Filter = "all" | "open" | "signed" | "lost";

interface AmbassadorProspectsTabProps {
  prospects: AmbassadorProspectDTO[];
  isLoading: boolean;
  onAddProspect: () => void;
  onEdit: (p: AmbassadorProspectDTO) => void;
  onDelete: (p: AmbassadorProspectDTO) => void;
  onBulkDelete?: (rows: AmbassadorProspectDTO[], clear: () => void) => void;
  onChangeStatus: (p: AmbassadorProspectDTO, status: string) => void;
}

const MATCH: Record<Filter, (p: AmbassadorProspectDTO) => boolean> = {
  all: () => true,
  open: (p) => OPEN_PROSPECT_STATUSES.includes(p.status),
  signed: (p) => SIGNED_PROSPECT_STATUSES.includes(p.status),
  lost: (p) => p.status === "PERDU",
};

export const AmbassadorProspectsTab: React.FC<AmbassadorProspectsTabProps> = ({
  prospects,
  isLoading,
  onAddProspect,
  onEdit,
  onDelete,
  onBulkDelete,
  onChangeStatus,
}) => {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prospects
      .filter(MATCH[filter])
      .filter(
        (p) =>
          !q ||
          [p.companyName, p.contactName, p.phone, p.sector, p.city, p.id].some((v) => v?.toLowerCase().includes(q)),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [prospects, filter, query]);

  const count = (f: Filter) => prospects.filter(MATCH[f]).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14.5px] text-ink-600">
          Chaque prospect déclaré est horodaté et protégé à votre nom (règle du premier déclarant).
        </p>
        <Button variant="secondary" onClick={onAddProspect} icon={<Plus className="h-4 w-4" />} className="shrink-0">
          Déclarer un prospect
        </Button>
      </div>

      <Card>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Chips<Filter>
            items={[
              { id: "all", label: `Tous (${count("all")})` },
              { id: "open", label: `En cours (${count("open")})` },
              { id: "signed", label: `Signés (${count("signed")})` },
              { id: "lost", label: `Perdus (${count("lost")})` },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <SearchBar value={query} onChange={setQuery} placeholder="Entreprise, contact, ville…" className="lg:w-80" />
        </div>

        <DataTable
          frame="inset"
          label="Mes prospects"
          rows={rows}
          rowKey={(p) => p.id}
          canSelect={(p) => !SIGNED_PROSPECT_STATUSES.includes(p.status)}
          bulkActions={
            onBulkDelete
              ? [{ label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: onBulkDelete }]
              : undefined
          }
          columns={prospectColumns({ onEdit, onDelete, onChangeStatus })}
          empty={
            <EmptyState
              icon={<Target className="h-5 w-5" />}
              title={
                isLoading ? "Chargement…" : prospects.length ? "Aucun prospect ne correspond" : "Aucun prospect déclaré"
              }
              text={
                isLoading
                  ? undefined
                  : prospects.length
                    ? "Modifiez le filtre ou la recherche."
                    : "Déclarez une entreprise intéressée par nos solutions pour la protéger à votre nom."
              }
              action={
                !isLoading &&
                !prospects.length && (
                  <Button size="sm" variant="secondary" onClick={onAddProspect} icon={<Plus className="h-4 w-4" />}>
                    Déclarer un prospect
                  </Button>
                )
              }
            />
          }
        />
      </Card>
    </div>
  );
};
