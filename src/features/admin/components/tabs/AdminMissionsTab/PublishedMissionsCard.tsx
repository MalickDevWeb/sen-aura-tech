/**
 * Missions des prestataires (admin) : liste des missions et formulaire « Publier une mission »
 * (POST /api/v1/prestations/admin/missions). Une mission ouverte apparaît dans « Demandes disponibles » de tous les
 * prestataires de la spécialité ; une mission adressée, chez le seul destinataire.
 */
import React, { useState } from "react";
import { Briefcase, PlusCircle, RefreshCw } from "lucide-react";
import { MISSION_STATUS_LABELS } from "@/domains/prestations";
import { missionPublishSchema, type MissionPublishData } from "@/services/api/contract/domains/prestations-v1";
import type { ProMissionDTO } from "@/services/api/contract/domains/workspace";
import {
  Button,
  Card,
  CardHeader,
  DataTable,
  Notice,
  PriceDisplay,
  Select,
  useNotice,
  type DataTableColumn,
} from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";
import { AdminFormDialog } from "../../AdminFormDialog";
import { missionFields, missionInitial, quoteOptionLabel } from "./missionForm";
import { usePublishedMissions } from "./usePublishedMissions";

const columns: DataTableColumn<ProMissionDTO>[] = [
  {
    key: "mission",
    header: "Mission",
    primary: true,
    render: (m) => (
      <span className="block">
        <span className="block font-semibold text-navy-900">{m.title}</span>
        <span className="block text-[12.5px] text-ink-600">
          {m.id} · {m.clientName}
        </span>
      </span>
    ),
  },
  { key: "pole", header: "Spécialité", render: (m) => m.pole },
  {
    key: "pro",
    header: "Prestataire",
    render: (m) => m.assignedPro || (m.isDirect ? "Adressée (en attente)" : "Ouverte"),
  },
  { key: "date", header: "Date", className: "whitespace-nowrap", render: (m) => formatDate(m.scheduledDate) || "—" },
  { key: "reward", header: "Rémunération", render: (m) => <PriceDisplay amountFcfa={m.rewardFCFA} /> },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (m) => <BusinessStatus status={m.status} labels={MISSION_STATUS_LABELS} />,
  },
];

export const PublishedMissionsCard: React.FC = () => {
  const { missions, quotes, providers, loading, error, reload, publish } = usePublishedMissions();
  const { notify, noticeEl } = useNotice();
  const [open, setOpen] = useState(false);
  const [devisId, setDevisId] = useState("");
  const quote = quotes.find((q) => q.id === devisId);

  const submit = async (_values: unknown, data: MissionPublishData) => {
    const res = await publish({ ...data, devisId: quote?.id });
    if (!res) notify("success", `Mission « ${data.title} » publiée pour les prestataires.`);
    return res;
  };

  return (
    <Card padding="lg">
      {noticeEl}
      <CardHeader
        title={loading || error ? "Missions des prestataires" : `Missions des prestataires (${missions.length})`}
        action={
          <Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={loading} onClick={reload}>
            Actualiser
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-ink-100 bg-ink-50 p-4 sm:flex-row sm:items-end">
        <Select
          label="Partir d'un devis accepté (facultatif)"
          value={devisId}
          onChange={(e) => setDevisId(e.target.value)}
          options={[
            { value: "", label: "Sans devis" },
            ...quotes.map((q) => ({ value: q.id, label: quoteOptionLabel(q) })),
          ]}
          className="flex-1"
        />
        <Button icon={<PlusCircle className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Publier une mission
        </Button>
      </div>
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <DataTable
        pageSize={10}
        label="Missions des prestataires"
        rows={missions}
        loading={loading && !missions.length}
        rowKey={(m) => m.id}
        columns={columns}
        searchText={(m) => `${m.id} ${m.title} ${m.clientName} ${m.pole} ${m.assignedPro || ""} ${m.region}`}
        searchPlaceholder="Mission, client, spécialité…"
        filters={[
          { id: "ALL", label: "Toutes" },
          { id: "OPEN", label: "Disponibles", match: (m) => m.status === "DISPONIBLE" },
          {
            id: "ONGOING",
            label: "En cours",
            match: (m) => !["DISPONIBLE", "TERMINEE", "ANNULEE"].includes(m.status),
          },
          { id: "DONE", label: "Terminées", match: (m) => m.status === "TERMINEE" },
        ]}
        empty={{
          icon: <Briefcase className="h-5 w-5" />,
          title: "Aucune mission",
          text: "Publiez une mission : elle sera proposée aux prestataires de la spécialité choisie.",
        }}
      />
      <AdminFormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Publier une mission"
        description={
          quote
            ? `À partir du devis ${quote.id} : vérifiez les informations reprises puis complétez spécialité, rémunération et date.`
            : "Sans destinataire, la mission est proposée à tous les prestataires de la spécialité."
        }
        fields={missionFields(providers)}
        initial={missionInitial(quote)}
        schema={missionPublishSchema}
        submitLabel="Publier la mission"
        onSubmit={submit}
      />
    </Card>
  );
};
