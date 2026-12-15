import React, { useMemo, useRef, useState } from "react";
import { useCan } from "@/shared/shell";
import { Trash2, Users } from "lucide-react";
import { BulkSelectionBar, Button, Chips, EmptyState, SearchBar, useNotice } from "@/shared/ui";
import { useTableSelection } from "@/shared/ui/DataTable/useTableSelection";
import { useAdminConfirm } from "@/features/admin";
import type { AdminActionResult } from "../../types";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { ApplicationTrashPinField, useBulkApplicationsTrash } from "./ApplicationTrashPinField";
import { AmbassadorApplicationCard } from "./AmbassadorApplicationCard";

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
  const trashApplication = (app: AmbassadorApplicationDTO) => {
    confirmationPinRef.current = "";
    confirm({
      title: "Mettre cette candidature dans la corbeille ?",
      message: `La candidature de ${app.fullName} pourra être restaurée ou supprimée définitivement depuis la corbeille.`,
      content: <ApplicationTrashPinField pinRef={confirmationPinRef} />,
      danger: true,
      confirmLabel: "Mettre dans la corbeille",
      onConfirm: async () => {
        const pin = confirmationPinRef.current;
        if (!/^\d{4}$/.test(pin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const result = await onDelete(app.id, pin);
        if (!result.ok) notify("error", result.error || "Déplacement dans la corbeille impossible.");
        else confirmationPinRef.current = "";
      },
    });
  };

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
              <input
                type="checkbox"
                checked={sel.allVisibleSelected}
                onChange={sel.toggleAllVisible}
                className="h-4 w-4 rounded border-ink-300 accent-navy-900"
              />
              Tout sélectionner ({rows.length})
            </label>
          )}
          <BulkSelectionBar
            selectedRows={sel.selectedRows}
            totalFilteredCount={sel.selectableFilteredCount}
            allVisibleSelected={sel.allVisibleSelected}
            allFilteredSelected={sel.allFilteredSelected}
            onToggleSelectAllVisible={sel.toggleAllVisible}
            onSelectAllFiltered={sel.selectAllFiltered}
            onClear={sel.clearSelection}
            bulkActions={
              canDelete
                ? [
                    {
                      label: "Mettre dans la corbeille",
                      icon: <Trash2 className="h-4 w-4" />,
                      tone: "danger",
                      onClick: bulkDeleteApps,
                    },
                  ]
                : []
            }
          />
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((app) => (
              <AmbassadorApplicationCard
                key={app.id}
                application={app}
                selected={sel.selectedKeys.has(app.id)}
                canDelete={canDelete}
                canDecide={canDecide}
                onSelect={() => sel.toggleRow(app.id)}
                onDetails={() => onDetails(app)}
                onReject={() => onReject(app)}
                onValidate={() => onValidate(app)}
                onTrash={() => trashApplication(app)}
              />
            ))}
          </ul>
        </div>
      )}
      {confirmDialog}
    </div>
  );
};
