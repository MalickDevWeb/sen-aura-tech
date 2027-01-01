export interface ProspectOutcomeMetric {
  sector?: string;
  city?: string;
  wins: number;
  losses: number;
  sampleSize: number;
  observedWinRatePercent?: number;
  confidenceInterval95?: {
    lowerPercent: number;
    upperPercent: number;
  };
}

export interface ProspectOutcomeAnalytics {
  overall: ProspectOutcomeMetric;
  bySector: ProspectOutcomeMetric[];
  bySectorCity: ProspectOutcomeMetric[];
}

export interface ProspectOutcomeBenchmark {
  metric: ProspectOutcomeMetric;
  scope: "SECTOR_CITY" | "SECTOR" | "OVERALL";
}

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function findProspectOutcomeBenchmark(
  analytics: ProspectOutcomeAnalytics,
  sector?: string,
  city?: string,
): ProspectOutcomeBenchmark | null {
  const normalizedSector = normalize(sector ?? "");
  const normalizedCity = normalize(city ?? "");
  const exact = analytics.bySectorCity.find(
    (metric) =>
      normalizedSector &&
      normalizedCity &&
      normalize(metric.sector ?? "") === normalizedSector &&
      normalize(metric.city ?? "") === normalizedCity,
  );
  if (exact) return { metric: exact, scope: "SECTOR_CITY" };

  const sectorMatch = analytics.bySector.find(
    (metric) => normalizedSector && normalize(metric.sector ?? "") === normalizedSector,
  );
  if (sectorMatch) return { metric: sectorMatch, scope: "SECTOR" };
  if (analytics.overall.sampleSize) return { metric: analytics.overall, scope: "OVERALL" };
  return null;
}
