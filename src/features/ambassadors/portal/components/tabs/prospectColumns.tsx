import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { DataTableColumn } from "@/shared/ui";
import { Button, PriceDisplay } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { SIGNED_PROSPECT_STATUSES, PROSPECT_STATUSES } from "../../../constants/program";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate } from "@/shared/utils/format";

interface ProspectColumnOptions {
  onEdit: (prospect: AmbassadorProspectDTO) => void;
  onDelete: (prospect: AmbassadorProspectDTO) => void;
  onChangeStatus: (prospect: AmbassadorProspectDTO, status: string) => void;
}

const SELF_STATUSES = PROSPECT_STATUSES.filter((status) => !SIGNED_PROSPECT_STATUSES.includes(status.value));

export function prospectColumns({
  onEdit,
  onDelete,
  onChangeStatus,
}: ProspectColumnOptions): DataTableColumn<AmbassadorProspectDTO>[] {
  return [
    {
      key: "company",
      header: "Entreprise",
      render: (prospect) => (
        <div className="min-w-0">
          <p className="font-semibold text-navy-900">{prospect.companyName}</p>
          <p className="text-[12.5px] text-ink-600">
            {prospect.contactName} · {prospect.phone}
          </p>
        </div>
      ),
    },
    {
      key: "need",
      header: "Besoin",
      render: (prospect) => <span className="line-clamp-2 max-w-xs text-ink-700">{prospect.clientNeed || "—"}</span>,
      hideOnMobile: true,
    },
    {
      key: "sector",
      header: "Secteur",
      render: (prospect) => (
        <span className="text-ink-700">{[prospect.sector, prospect.city].filter(Boolean).join(" · ") || "—"}</span>
      ),
    },
    {
      key: "budget",
      header: "Budget estimé",
      align: "right",
      render: (prospect) => (
        <PriceDisplay variant="amount" amountFcfa={prospect.estimatedBudgetFCFA} className="whitespace-nowrap" />
      ),
    },
    {
      key: "date",
      header: "Déclaré le",
      render: (prospect) => (
        <span className="whitespace-nowrap text-ink-600">{formatDate(prospect.createdAt) || "—"}</span>
      ),
    },
    {
      key: "code",
      header: "Code",
      render: (prospect) => <span className="whitespace-nowrap text-[12.5px] text-ink-600">{prospect.id}</span>,
      hideOnMobile: true,
    },
    {
      key: "status",
      header: "Étape",
      render: (prospect) =>
        SIGNED_PROSPECT_STATUSES.includes(prospect.status) ? (
          <AmbassadorStatusBadge status={prospect.status} />
        ) : (
          <select
            aria-label={`Étape de ${prospect.companyName}`}
            value={prospect.status}
            onChange={(event) => onChangeStatus(prospect, event.target.value)}
            className="h-9 w-full min-w-0 max-w-[13rem] rounded-lg border border-ink-200 bg-surface px-2 text-[12.5px] text-navy-900 focus:border-navy-900 focus:outline-none"
          >
            {SELF_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (prospect) => (
        <div className="flex justify-end gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(prospect)}
            aria-label={`Modifier ${prospect.companyName}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          {!SIGNED_PROSPECT_STATUSES.includes(prospect.status) && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onDelete(prospect)}
              aria-label={`Supprimer ${prospect.companyName}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];
}
