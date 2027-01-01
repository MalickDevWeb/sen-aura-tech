import { PROSPECT_STATUS_LABELS } from "@/domains/intelligence";
import type { IntelligenceProspectDTO } from "@/services/api/contract/domains/intelligence";

const CSV_HEADERS = [
  "Nom",
  "Secteur",
  "Ville",
  "Adresse",
  "Site web",
  "Téléphone",
  "Statut",
  "Prochaine action",
  "Échéance",
  "Créé le",
  "Mis à jour le",
];

const csvCell = (value: string | number | undefined): string => {
  const text = String(value ?? "");
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const serializeProspectsCsv = (prospects: IntelligenceProspectDTO[]): string => {
  const lines = prospects.map((prospect) =>
    [
      prospect.name,
      prospect.sector,
      prospect.city,
      prospect.address,
      prospect.websiteUrl,
      prospect.phone,
      PROSPECT_STATUS_LABELS[prospect.status],
      prospect.nextAction,
      prospect.nextActionAt,
      prospect.createdAt,
      prospect.updatedAt,
    ]
      .map(csvCell)
      .join(","),
  );
  return `\uFEFF${[CSV_HEADERS.map(csvCell).join(","), ...lines].join("\r\n")}`;
};

export const downloadProspectsCsv = (prospects: IntelligenceProspectDTO[], date = new Date()): void => {
  const file = new Blob([serializeProspectsCsv(prospects)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `prospects-${date.toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
