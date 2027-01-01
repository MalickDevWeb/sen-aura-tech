import type { IntelligenceProspectActivityDTO } from "@/services/api/contract/domains/intelligence";

export type ProspectActivityFilter = "ALL" | IntelligenceProspectActivityDTO["activityType"];

export const ACTIVITY_TYPE_LABELS: Record<IntelligenceProspectActivityDTO["activityType"], string> = {
  STATUS_CHANGE: "Changement de statut",
  NEXT_ACTION: "Prochaine action",
  CALL: "Appel",
  EMAIL: "E-mail",
  MEETING: "Rendez-vous",
  NOTE: "Note",
  QUOTE: "Devis",
  PAYMENT: "Paiement",
};

const normalizeSearchText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr-FR");

export const filterProspectActivities = (
  activities: IntelligenceProspectActivityDTO[],
  activityFilter: ProspectActivityFilter,
  search: string,
): IntelligenceProspectActivityDTO[] => {
  const normalizedSearch = normalizeSearchText(search.trim());
  return activities.filter((activity) => {
    if (activityFilter !== "ALL" && activity.activityType !== activityFilter) return false;
    const searchableText = normalizeSearchText(
      `${activity.title} ${activity.detail ?? ""} ${ACTIVITY_TYPE_LABELS[activity.activityType]}`,
    );
    return searchableText.includes(normalizedSearch);
  });
};
