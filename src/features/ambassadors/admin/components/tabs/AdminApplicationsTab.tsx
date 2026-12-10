import React, { useMemo, useRef, useState } from "react";
import { useCan } from "@/shared/shell";
import { Eye, Mail, Phone, Trash2, Users } from "lucide-react";
import { Badge, BulkSelectionBar, Button, Card, Chips, EmptyState, SearchBar, useNotice } from "@/shared/ui";
import { useTableSelection } from "@/shared/ui/DataTable/useTableSelection";
import { useAdminConfirm } from "@/features/admin";
import type { AdminActionResult } from "../../types";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { ApplicationTrashPinField, useBulkApplicationsTrash } from "./ApplicationTrashPinField";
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
  onDelete: (id: string, confirmationPin: string) => Promise<AdminActionResult>;
}

type Filter = "ALL" | "EN_ATTENTE" | "VALIDE" | "REFUSE";

/** Candidatures au programme : filtre par statut, recherche, validation / refus. */
export const AdminApplicationsTab: React.FC<AdminApplicationsTabProps> = ({
  applications,
  isLoading,
  onDetails,
  onValidate,
  onReject,
  onDelete,
}) => {
  const [filter, setFilter] = useState<Filter>("EN_ATTENTE");
  const canDecide = useCan("ambassadeurs.candidatures", "valider");
  const canDelete = useCan("ambassadeurs.candidatures", "supprimer");
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const confirmationPinRef = useRef("");
  const [query, setQuery] = useState("");
  const activeApplications = useMemo(
    () => applications.filter((app) => app.fullName !== "Compte supprimé" || Boolean(app.phone || app.email)),
    [applications],
  );
  const count = (s: Filter) =>
    s === "ALL" ? activeApplications.length : activeApplications.filter((a) => a.status === s).length;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeApplications
      .filter((a) => filter === "ALL" || a.status === filter)
      .filter(
        (a) =>
          !q ||
          [a.fullName, a.phone, a.email, a.city, a.profession, a.ambassadorCode].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      );
  }, [activeApplications, filter, query]);

  const sel = useTableSelection(canDelete, activeApplications, rows, rows, (a) => a.id);
  const bulkDeleteApps = useBulkApplicationsTrash(confirm, notify, onDelete);

  return (
    <div className="space-y-5">
      {noticeEl}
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
        <div className="space-y-3">
          {canDelete && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-navy-900">
              <input type="checkbox" checked={sel.allVisibleSelected} onChange={sel.toggleAllVisible} className="h-4 w-4 rounded border-ink-300 accent-navy-900" />
              Tout sélectionner ({rows.length})
            </label>
          )}
          <BulkSelectionBar
            selectedRows={sel.selectedRows} totalFilteredCount={sel.selectableFilteredCount}
            allVisibleSelected={sel.allVisibleSelected} allFilteredSelected={sel.allFilteredSelected}
            onToggleSelectAllVisible={sel.toggleAllVisible} onSelectAllFiltered={sel.selectAllFiltered} onClear={sel.clearSelection}
            bulkActions={canDelete ? [{ label: "Mettre dans la corbeille", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: bulkDeleteApps }] : []}
          />
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((app) => (
              <Card as="li" key={app.id} className={`flex flex-col ${sel.selectedKeys.has(app.id) ? "border-gold-400! bg-gold-50/70!" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  {canDelete && (
                    <input type="checkbox" checked={sel.selectedKeys.has(app.id)} onChange={() => sel.toggleRow(app.id)} aria-label={`Sélectionner ${app.fullName}`} className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 accent-navy-900" />
                  )}
                  <div className="min-w-0 flex-1">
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
                  {canDelete && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Mettre la candidature de ${app.fullName} dans la corbeille`}
                      icon={<Trash2 className="h-4 w-4" />}
                      onClick={() => {
                        confirmationPinRef.current = "";
                        confirm({
                          title: "Mettre cette candidature dans la corbeille ?",
                          message: `La candidature de ${app.fullName} pourra être restaurée ou supprimée définitivement depuis la corbeille.`,
                          content: <ApplicationTrashPinField pinRef={confirmationPinRef} />,
                          danger: true,
                          confirmLabel: "Mettre dans la corbeille",
                          onConfirm: async () => {
                            const pin = confirmationPinRef.current;
                            if (!/^\d{4}$/.test(pin))
                              return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
                            const result = await onDelete(app.id, pin);
                            if (!result.ok)
                              notify("error", result.error || "Déplacement dans la corbeille impossible.");
                            else {
                              confirmationPinRef.current = "";
                            }
                          },
                        });
                      }}
                    />
                  )}
                </div>
              </div>
            </Card>
            ))}
          </ul>
        </div>
      )}
      {confirmDialog}
    </div>
  );
};
