import React, { useMemo, useState } from "react";
import { useCan } from "@/shared/shell";
import { Eye, Mail, Phone, Users } from "lucide-react";
import { Badge, Button, Card, Chips, EmptyState, SearchBar } from "@/shared/ui";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import {
  ambassadorRefusedMessage,
  ambassadorSuspendedMessage,
  ambassadorValidatedMessage,
} from "@/services/notifications";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";

/** Message « Prévenir sur WhatsApp » selon la décision prise ; vide tant que la candidature est à l'étude. */
function decisionMessage(app: AmbassadorApplicationDTO): string {
  if (app.status === "VALIDE") return ambassadorValidatedMessage(app.fullName, app.ambassadorCode);
  if (app.status === "REFUSE") return ambassadorRefusedMessage(app.fullName, app.feedbackNotes);
  if (app.status === "SUSPENDU") return ambassadorSuspendedMessage(app.fullName, app.ambassadorCode, app.feedbackNotes);
  return "";
}

interface AdminApplicationsTabProps {
  applications: AmbassadorApplicationDTO[];
  isLoading: boolean;
  onDetails: (app: AmbassadorApplicationDTO) => void;
  onValidate: (app: AmbassadorApplicationDTO) => void;
  onReject: (app: AmbassadorApplicationDTO) => void;
}

type Filter = "ALL" | "EN_ATTENTE" | "VALIDE" | "REFUSE";

/** Candidatures au programme : filtre par statut, recherche, validation / refus. */
export const AdminApplicationsTab: React.FC<AdminApplicationsTabProps> = ({
  applications,
  isLoading,
  onDetails,
  onValidate,
  onReject,
}) => {
  const [filter, setFilter] = useState<Filter>("EN_ATTENTE");
  const canDecide = useCan("ambassadeurs.candidatures", "valider");
  const [query, setQuery] = useState("");
  const count = (s: Filter) => (s === "ALL" ? applications.length : applications.filter((a) => a.status === s).length);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications
      .filter((a) => filter === "ALL" || a.status === filter)
      .filter(
        (a) =>
          !q ||
          [a.fullName, a.phone, a.email, a.city, a.profession, a.ambassadorCode].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      );
  }, [applications, filter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Chips<Filter>
          items={[
            { id: "EN_ATTENTE", label: `En attente (${count("EN_ATTENTE")})` },
            { id: "VALIDE", label: `Validées (${count("VALIDE")})` },
            { id: "REFUSE", label: `Refusées (${count("REFUSE")})` },
            { id: "ALL", label: `Toutes (${count("ALL")})` },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <SearchBar value={query} onChange={setQuery} placeholder="Nom, téléphone, ville, métier…" className="lg:w-80" />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={isLoading ? "Chargement des candidatures…" : "Aucune candidature"}
          text={
            isLoading
              ? undefined
              : filter === "EN_ATTENTE" && !query
                ? "Toutes les candidatures ont été traitées."
                : "Modifiez le filtre ou la recherche."
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((app) => (
            <Card as="li" key={app.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[15.5px] font-bold text-navy-900">{app.fullName}</p>
                  <p className="truncate text-[13px] text-ink-600">
                    {app.profession || "—"} · {app.city || "—"}
                  </p>
                </div>
                <AmbassadorStatusBadge status={app.status} />
              </div>
              <ul className="mt-3 space-y-1.5 text-[13px] text-ink-700">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                  {app.phone}
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                  <span className="truncate">{app.email}</span>
                </li>
              </ul>
              {app.motivation && (
                <p className="mt-3 line-clamp-2 text-[13px] italic text-ink-600">« {app.motivation} »</p>
              )}
              {app.status === "VALIDE" && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {app.ambassadorCode && <Badge tone="navy">{app.ambassadorCode}</Badge>}
                  <Badge tone="gold">
                    {app.tier || "—"} · {app.commissionRatePercent ?? "—"} %
                  </Badge>
                </div>
              )}
              <div className="mt-auto pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 pt-3">
                  <Button size="sm" variant="ghost" onClick={() => onDetails(app)} icon={<Eye className="h-4 w-4" />}>
                    Dossier
                  </Button>
                  {canDecide && app.status === "EN_ATTENTE" && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => onReject(app)}>
                        Refuser
                      </Button>
                      <Button size="sm" onClick={() => onValidate(app)}>
                        Valider
                      </Button>
                    </div>
                  )}
                  <WhatsAppNotifyButton phone={app.phone} message={decisionMessage(app)} />
                </div>
              </div>
            </Card>
          ))}
        </ul>
      )}
    </div>
  );
};
