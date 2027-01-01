import React, { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { canTransitionProspectStatus, PROSPECT_STATUS_LABELS, type ProspectStatus } from "@/domains/intelligence";
import {
  INTELLIGENCE_PROSPECT_STATUSES,
  intelligenceActivityCreateSchema,
  intelligenceNextActionSchema,
  type IntelligenceProspectActivityDTO,
  type IntelligenceProspectDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Input, Notice, Select } from "@/shared/ui";

interface Props {
  prospect: IntelligenceProspectDTO;
  onUpdated: (prospect: IntelligenceProspectDTO) => void;
}

const ACTIVITY_OPTIONS = [
  { value: "CALL", label: "Appel" },
  { value: "EMAIL", label: "E-mail" },
  { value: "MEETING", label: "Rendez-vous" },
  { value: "NOTE", label: "Note" },
  { value: "QUOTE", label: "Devis" },
  { value: "PAYMENT", label: "Paiement" },
] as const;

const ACTIVITY_TYPE_LABELS: Record<IntelligenceProspectActivityDTO["activityType"], string> = {
  STATUS_CHANGE: "Changement de statut",
  NEXT_ACTION: "Prochaine action",
  CALL: "Appel",
  EMAIL: "E-mail",
  MEETING: "Rendez-vous",
  NOTE: "Note",
  QUOTE: "Devis",
  PAYMENT: "Paiement",
};

const formatActivityDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectActionsPanel: React.FC<Props> = ({ prospect, onUpdated }) => {
  const [status, setStatus] = useState<ProspectStatus>(prospect.status);
  const [nextAction, setNextAction] = useState(prospect.nextAction ?? "");
  const [nextActionAt, setNextActionAt] = useState("");
  const [activityType, setActivityType] = useState<(typeof ACTIVITY_OPTIONS)[number]["value"]>("NOTE");
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDetail, setActivityDetail] = useState("");
  const [activities, setActivities] = useState<IntelligenceProspectActivityDTO[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    const result = await intelligenceApi.activities(prospect.id);
    if (result.ok && result.data) setActivities(result.data.activities);
  };

  useEffect(() => {
    void reload();
  }, [prospect.id]);

  const changeStatus = async () => {
    setError(null);
    setSaving(true);
    const result = await intelligenceApi.changeStatus(prospect.id, status);
    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "Le statut n'a pas pu être changé.");
      return;
    }
    onUpdated(result.data.prospect);
    await reload();
  };

  const scheduleAction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = intelligenceNextActionSchema.safeParse({
      nextAction,
      nextActionAt: nextActionAt ? new Date(nextActionAt).toISOString() : "",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifiez la prochaine action.");
      return;
    }
    setSaving(true);
    const result = await intelligenceApi.scheduleNextAction(prospect.id, parsed.data);
    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "La prochaine action n'a pas pu être enregistrée.");
      return;
    }
    onUpdated(result.data.prospect);
    await reload();
  };

  const addActivity = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = intelligenceActivityCreateSchema.safeParse({
      type: activityType,
      title: activityTitle,
      detail: activityDetail,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifiez l'activité.");
      return;
    }
    setSaving(true);
    const result = await intelligenceApi.createActivity(prospect.id, parsed.data);
    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "L'activité n'a pas pu être enregistrée.");
      return;
    }
    setActivityTitle("");
    setActivityDetail("");
    await reload();
  };

  return (
    <Card padding="lg">
      <CardHeader title="Suivi commercial" />
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="space-y-3">
          <Select
            label="Statut"
            value={status}
            options={INTELLIGENCE_PROSPECT_STATUSES.filter((value) =>
              canTransitionProspectStatus(prospect.status, value),
            ).map((value) => ({ value, label: PROSPECT_STATUS_LABELS[value] }))}
            onChange={(event) => setStatus(event.target.value as ProspectStatus)}
          />
          <Button loading={saving} icon={<Check className="h-4 w-4" />} onClick={() => void changeStatus()}>
            Mettre à jour
          </Button>
          <form onSubmit={scheduleAction} className="space-y-3 border-t border-ink-100 pt-4">
            <Input
              label="Prochaine action"
              value={nextAction}
              onChange={(event) => setNextAction(event.target.value)}
              maxLength={200}
            />
            <Input
              label="Échéance"
              type="datetime-local"
              value={nextActionAt}
              onChange={(event) => setNextActionAt(event.target.value)}
            />
            <Button type="submit" loading={saving}>
              Programmer
            </Button>
          </form>
        </div>
        <div>
          <form onSubmit={addActivity} className="space-y-3">
            <Select
              label="Type"
              value={activityType}
              options={[...ACTIVITY_OPTIONS]}
              onChange={(event) => setActivityType(event.target.value as typeof activityType)}
            />
            <Input
              label="Titre"
              value={activityTitle}
              onChange={(event) => setActivityTitle(event.target.value)}
              maxLength={200}
            />
            <Input
              label="Détail"
              value={activityDetail}
              onChange={(event) => setActivityDetail(event.target.value)}
              maxLength={4000}
            />
            <Button type="submit" loading={saving} icon={<Plus className="h-4 w-4" />}>
              Ajouter
            </Button>
          </form>
          <ul className="mt-4 space-y-2">
            {activities.map((activity) => (
              <li key={activity.id} className="rounded-lg border border-ink-100 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy-900">{activity.title}</p>
                  <Badge tone="neutral">{ACTIVITY_TYPE_LABELS[activity.activityType]}</Badge>
                </div>
                <time dateTime={activity.occurredAt} className="mt-1 block text-xs text-ink-500">
                  {formatActivityDate(activity.occurredAt)}
                </time>
                {activity.detail && <p className="text-ink-700">{activity.detail}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
};
