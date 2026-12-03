import React from "react";
import type { PartnerProjectDTO } from "@/services/api/contract/domains/quotes";
import { Card, CardHeader, PriceDisplay, StatusBadge } from "@/shared/ui";
import { PROJECT_STATUS, fmtDate, type PartnerSection } from "./labels";

/** Liste des projets apportés (3 derniers sur la vue d'ensemble). */
export const PartnerProjectsCard: React.FC<{
  section?: PartnerSection;
  onNavigate?: (section: PartnerSection) => void;
  projects: PartnerProjectDTO[];
}> = ({ section, onNavigate, projects }) => {
  const projectList = section === "overview" ? projects.slice(0, 3) : projects;
  return (
    <Card>
      <CardHeader
        title={section === "overview" ? "Projets récents" : "Mes projets"}
        action={
          section === "overview" && projects.length > 3 && onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="text-[13.5px] font-semibold text-navy-900 hover:text-gold-700"
            >
              Voir tout →
            </button>
          ) : undefined
        }
      />
      {projects.length === 0 ? (
        <p className="text-[14px] text-ink-500">Aucun projet pour le moment.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {projectList.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-navy-900">{p.title}</p>
                <p className="text-[13px] text-ink-500">
                  {p.clientName} · {fmtDate(p.createdAt)} · <PriceDisplay amountFcfa={p.amountFCFA} variant="amount" />
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-semibold text-navy-900">
                  Commission <PriceDisplay amountFcfa={p.commissionFCFA} variant="amount" />
                </span>
                <StatusBadge status={p.status} label={PROJECT_STATUS[p.status]} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
