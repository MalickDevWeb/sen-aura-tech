import React, { useState } from "react";
import type { IntelligenceProspectActivityDTO } from "@/services/api/contract/domains/intelligence";
import { Badge, Input, Select } from "@/shared/ui";
import { ACTIVITY_TYPE_LABELS, filterProspectActivities, type ProspectActivityFilter } from "./activity-search";

const ACTIVITY_TYPES = [
  "STATUS_CHANGE",
  "NEXT_ACTION",
  "CALL",
  "EMAIL",
  "MEETING",
  "NOTE",
  "QUOTE",
  "PAYMENT",
] as const satisfies readonly IntelligenceProspectActivityDTO["activityType"][];

const ACTIVITY_FILTER_OPTIONS: { value: ProspectActivityFilter; label: string }[] = [
  { value: "ALL", label: "Toutes les activités" },
  ...ACTIVITY_TYPES.map((value) => ({ value, label: ACTIVITY_TYPE_LABELS[value] })),
];

const formatActivityDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

interface Props {
  activities: IntelligenceProspectActivityDTO[];
}

export const ProspectActivityLog: React.FC<Props> = ({ activities }) => {
  const [activityFilter, setActivityFilter] = useState<ProspectActivityFilter>("ALL");
  const [search, setSearch] = useState("");
  const filteredActivities = filterProspectActivities(activities, activityFilter, search);

  return (
    <>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Input
          type="search"
          label="Rechercher dans le journal"
          placeholder="Titre, détail ou type"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          label="Filtrer par type"
          value={activityFilter}
          options={ACTIVITY_FILTER_OPTIONS}
          onChange={(event) => {
            const selectedOption = ACTIVITY_FILTER_OPTIONS.find(({ value }) => value === event.target.value);
            if (selectedOption) setActivityFilter(selectedOption.value);
          }}
        />
      </div>
      {activities.length > 0 && filteredActivities.length === 0 ? (
        <p className="mt-3 text-sm text-ink-600">
          Aucune activité ne correspond à la recherche et au type sélectionné.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {filteredActivities.map((activity) => (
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
      )}
    </>
  );
};
