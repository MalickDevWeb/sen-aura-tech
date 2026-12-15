/**
 * Missions des prestataires (admin) : liste des missions et formulaire « Publier une mission »
 * (POST /api/v1/prestations/admin/missions). Une mission ouverte apparaît dans « Demandes disponibles » de tous les
 * prestataires de la spécialité ; une mission adressée, chez le seul destinataire. Arrêt avec motif : « Annuler la
 * mission » (pas encore partie) ou « Interrompre la mission » (déjà partie, ne sera pas terminée).
 */
import React, { useState } from "react";
import { useCan } from "@/shared/shell";
import { useSystemConfig } from "@/config/system-config";
import { Ban, Briefcase, OctagonX, PlusCircle, RefreshCw } from "lucide-react";
import {
  missionPublishSchema,
  type MissionDTO,
  type MissionPublishData,
} from "@/services/api/contract/domains/prestations-v1";
import { cancelReasonSchema } from "@/services/api/contract/domains/cancel-reason";
import { Button, Card, CardHeader, DataTable, Notice, ReasonDialog, Select, useNotice } from "@/shared/ui";
import { AdminFormDialog } from "../../AdminFormDialog";
import { allowIf } from "../../../hooks/teamGate";
import { canCancelMission, canInterruptMission, missionColumns as columns } from "./missionColumns";
import { missionFields, missionInitial, quoteOptionLabel } from "./missionForm";
import { usePublishedMissions, type MissionStopKind } from "./usePublishedMissions";

const STOP = {
  cancel: {
    title: "Annuler la mission ?",
    effect: "le prestataire et le client sont prévenus ; rien n'est crédité au prestataire.",
    done: "annulée",
  },
  interrupt: {
    title: "Interrompre la mission ?",
    effect:
      "la mission déjà partie ne sera pas terminée. Rien n'est crédité au prestataire ni encaissé auprès du client (un dédommagement passe par une correction de son portefeuille).",
    done: "interrompue",
  },
} as const;

export const PublishedMissionsCard: React.FC = () => {
  const config = useSystemConfig();
  const { missions, quotes, providers, loading, error, reload, publish, stop } = usePublishedMissions();
  const [stopping, setStopping] = useState<{ mission: MissionDTO; kind: MissionStopKind } | null>(null);
  const { notify, noticeEl } = useNotice();
  const [open, setOpen] = useState(false);
  const [devisId, setDevisId] = useState("");
  const quote = quotes.find((q) => q.id === devisId);
  const canPublish = useCan("prestations.missions", "creer");
  const canCancel = useCan("prestations.missions", "supprimer");
  const canInterrupt = useCan("prestations.missions", "modifier");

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
      {canPublish && (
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
      )}
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <DataTable<MissionDTO>
        pageSize={10}
        label="Missions des prestataires"
        rows={missions}
        loading={loading && !missions.length}
        rowKey={(m) => m.id}
        columns={columns}
        searchText={(m) => `${m.id} ${m.title} ${m.clientName} ${m.pole} ${m.assignedPro || ""} ${m.region}`}
        searchPlaceholder="Mission, client, spécialité…"
        actions={[
          allowIf(canCancel, {
            label: "Annuler la mission",
            icon: <Ban className="h-4 w-4" />,
            tone: "danger",
            hidden: (m) => !canCancelMission(m),
            onClick: (m) => setStopping({ mission: m, kind: "cancel" }),
          }),
          allowIf(canInterrupt, {
            label: "Interrompre la mission",
            icon: <OctagonX className="h-4 w-4" />,
            tone: "danger",
            hidden: (m) => !canInterruptMission(m),
            onClick: (m) => setStopping({ mission: m, kind: "interrupt" }),
          }),
        ]}
        filters={[
          { id: "ALL", label: "Toutes" },
          { id: "OPEN", label: "Disponibles", match: (m) => m.status === "DISPONIBLE" },
          {
            id: "ONGOING",
            label: "En cours",
            match: (m) => !["DISPONIBLE", "TERMINEE", "ANNULEE"].includes(m.status),
          },
          { id: "DONE", label: "Terminées", match: (m) => m.status === "TERMINEE" },
          { id: "CANCELLED", label: "Annulées", match: (m) => m.status === "ANNULEE" },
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
            ? `À partir du devis ${quote.id} : vérifiez les informations reprises puis complétez spécialité, rémunération et date. Le devis est déjà payé par le client : aucun prix client n'est demandé.`
            : "Sans destinataire, la mission est proposée à tous les prestataires de la spécialité."
        }
        fields={missionFields(
          providers,
          !!quote,
          config.categories.providers.map((category) => category.label),
        )}
        initial={missionInitial(quote)}
        schema={missionPublishSchema}
        submitLabel="Publier la mission"
        onSubmit={submit}
      />
      <ReasonDialog
        open={!!stopping}
        onClose={() => setStopping(null)}
        title={STOP[stopping?.kind ?? "cancel"].title}
        message={
          stopping
            ? `« ${stopping.mission.title} » (${stopping.mission.id}) : ${STOP[stopping.kind].effect}`
            : undefined
        }
        schema={cancelReasonSchema}
        label={stopping?.kind === "interrupt" ? "Motif de l'interruption" : "Motif de l'annulation"}
        hint="5 caractères minimum."
        confirmLabel={stopping?.kind === "interrupt" ? "Interrompre la mission" : "Annuler la mission"}
        onConfirm={async (reason) => {
          if (!stopping) return;
          const failed = await stop(stopping.mission.id, reason, stopping.kind);
          if (!failed) notify("success", `Mission ${stopping.mission.id} ${STOP[stopping.kind].done}.`);
          return failed;
        }}
      />
    </Card>
  );
};
