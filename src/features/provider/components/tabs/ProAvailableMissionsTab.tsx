import React, { useCallback, useMemo, useState } from "react";
import { Briefcase, Check, Eye, MapPin, CalendarClock, RefreshCw } from "lucide-react";
import {
  Button,
  Chips,
  Dialog,
  EmptyState,
  PriceDisplay,
  SearchBar,
  CellText,
  DataTable,
  type DataTableColumn,
} from "@/shared/ui";
import type { Mission } from "../../hooks/useProDashboard";
import { MissionStatusBadge } from "../MissionStatusBadge";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";

interface ProAvailableMissionsTabProps {
  availableMissions: Mission[];
  loading: boolean;
  actionLoading: string | null;
  onAccept: (id: string) => void;
  onRefresh: () => void;
}

const ALL = "ALL";

export const ProAvailableMissionsTab: React.FC<ProAvailableMissionsTabProps> = ({
  availableMissions,
  loading,
  actionLoading,
  onAccept,
  onRefresh,
}) => {
  const [search, setSearch] = useState("");
  const [pole, setPole] = useState<string>(ALL);
  const [selected, setSelected] = useState<Mission | null>(null);
  const closeDetail = useCallback(() => setSelected(null), []);

  // Filtres de pôle construits à partir des missions réellement publiées.
  const poles = useMemo(
    () => Array.from(new Set(availableMissions.map((m) => m.pole).filter(Boolean))),
    [availableMissions],
  );
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableMissions.filter(
      (m) =>
        (pole === ALL || m.pole === pole) &&
        (!q ||
          [m.title, m.location, m.clientName, m.pole].some((v) =>
            String(v || "")
              .toLowerCase()
              .includes(q),
          )),
    );
  }, [availableMissions, search, pole]);

  const columns: DataTableColumn<Mission>[] = [
    {
      key: "mission",
      header: "Demande",
      primary: true,
      render: (m) => (
        <CellText
          icon={<Briefcase className="h-4 w-4" />}
          title={m.title}
          sub={[m.pole, m.isDirect ? "Demande qui vous est adressée" : ""].filter(Boolean).join(" · ")}
        />
      ),
    },
    { key: "place", header: "Lieu", render: (m) => m.location || "—" },
    { key: "date", header: "Date prévue", render: (m) => formatDate(m.scheduledDate) || "À planifier" },
    { key: "reward", header: "Rémunération", render: (m) => <PriceDisplay amountFcfa={m.rewardFCFA} /> },
    {
      key: "status",
      header: "Statut",
      aside: true,
      hideOnMobile: true,
      render: (m) => <MissionStatusBadge status={m.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <TabHeader
        title="Demandes disponibles"
        count={availableMissions.length}
        subtitle="Interventions publiées par SEN AURA TECH : acceptez celles qui correspondent à vos compétences et à vos zones."
        actions={
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />}
            onClick={onRefresh}
            disabled={loading}
          >
            Actualiser
          </Button>
        }
      />

      {availableMissions.length > 0 && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Rechercher une ville, un client, un type…"
            className="lg:w-96"
          />
          {poles.length > 1 && (
            <Chips
              items={[{ id: ALL, label: "Tous" }, ...poles.map((p) => ({ id: p, label: p }))]}
              value={pole}
              onChange={setPole}
            />
          )}
        </div>
      )}

      <DataTable
        label="Demandes d'intervention disponibles"
        rows={rows}
        rowKey={(m) => m.id}
        columns={columns}
        loading={loading}
        actions={(m) => (
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Check className="h-4 w-4" />}
              loading={actionLoading === m.id}
              onClick={() => onAccept(m.id)}
            >
              Accepter
            </Button>
            <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setSelected(m)}>
              Détails
            </Button>
          </>
        )}
        empty={
          <EmptyState
            icon={<Briefcase className="h-5 w-5" />}
            title={
              availableMissions.length
                ? "Aucune demande ne correspond à votre recherche"
                : "Aucune demande disponible pour le moment"
            }
            text="Les nouvelles interventions publiées apparaissent ici. Gardez votre profil et vos zones à jour."
          />
        }
      />

      <Dialog
        open={!!selected}
        onClose={closeDetail}
        title={selected?.title || "Demande"}
        description={selected ? [selected.id, selected.pole].filter(Boolean).join(" · ") : undefined}
        footer={
          selected && (
            <Button
              variant="secondary"
              icon={<Check className="h-4 w-4" />}
              loading={actionLoading === selected.id}
              onClick={async () => {
                await onAccept(selected.id);
                setSelected(null);
              }}
            >
              Accepter cette mission
            </Button>
          )
        }
      >
        {selected && (
          <div className="space-y-3 text-[14px] text-ink-700">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold-600" aria-hidden="true" /> {selected.location || "Lieu à confirmer"}
            </p>
            <p className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-gold-600" aria-hidden="true" />{" "}
              {formatDate(selected.scheduledDate, { withTime: true }) || "Date à planifier"}
            </p>
            <p>
              Rémunération : <PriceDisplay amountFcfa={selected.rewardFCFA} />
            </p>
            {selected.clientName && <p>Client : {selected.clientName}</p>}
            {selected.description && (
              <p className="whitespace-pre-line rounded-2xl bg-ink-50 p-4 leading-relaxed">{selected.description}</p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
};
