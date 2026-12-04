/** Prospects du réseau (admin) : colonnes du tableau, dont le changement d'étape. */
import React from "react";
import { PriceDisplay, type DataTableColumn } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { PROSPECT_STATUSES } from "../../../../constants/program";
import { AmbassadorStatusBadge } from "../../../../components/AmbassadorStatusBadge";

export const prospectColumns = (
  onChangeStatus: (id: string, status: string) => void,
  /** Étape en lecture seule (membre de l'équipe : changement réservé au super-administrateur) */
  readOnly = false,
): DataTableColumn<AmbassadorProspectDTO>[] => [
  {
    key: "company",
    header: "Entreprise",
    render: (p) => (
      <div>
        <p className="font-semibold text-navy-900">{p.companyName}</p>
        <p className="text-[12.5px] text-ink-600">
          {p.contactName} · {p.phone}
        </p>
      </div>
    ),
  },
  {
    key: "amb",
    header: "Ambassadeur",
    render: (p) => (
      <div>
        <p className="font-medium text-navy-900">{p.ambassadorName || "—"}</p>
        <p className="text-[12px] text-ink-500">{p.ambassadorCode}</p>
      </div>
    ),
  },
  {
    key: "need",
    header: "Besoin",
    hideOnMobile: true,
    render: (p) => <span className="line-clamp-2 max-w-[16rem] text-ink-700">{p.clientNeed || "—"}</span>,
  },
  {
    key: "budget",
    header: "Budget estimé",
    align: "right",
    render: (p) => <PriceDisplay variant="amount" amountFcfa={p.estimatedBudgetFCFA} className="whitespace-nowrap" />,
  },
  {
    key: "status",
    header: "Étape",
    render: (p) => (
      <div className="flex flex-col items-end gap-1.5 md:items-start">
        <AmbassadorStatusBadge status={p.status} />
        {/* Lecture seule (rôle sans droit de modification) : l'étape s'affiche, sans liste à changer. */}
        {!readOnly && (
          <select
            aria-label={`Changer l'étape de ${p.companyName}`}
            value={p.status}
            onChange={(e) => onChangeStatus(p.id, e.target.value)}
            className="h-9 w-full min-w-0 max-w-[13rem] rounded-lg border border-ink-200 bg-surface px-2 text-[12.5px] text-navy-900 focus:border-navy-900 focus:outline-none"
          >
            {PROSPECT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        )}
      </div>
    ),
  },
];
