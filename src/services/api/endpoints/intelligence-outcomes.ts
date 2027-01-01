import type {
  IntelligenceOutcomeAnalyticsDTO,
  IntelligenceOutcomeMetricDTO,
} from "../contract/domains/intelligence";
import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";

const toMetric = mapper<IntelligenceOutcomeMetricDTO>({
  sector: f.optStr(),
  city: f.optStr(),
  wins: f.num(),
  losses: f.num(),
  sampleSize: f.num(),
  observedWinRatePercent: f.optNum(),
  confidenceInterval95: f.optObj(
    mapper<NonNullable<IntelligenceOutcomeMetricDTO["confidenceInterval95"]>>({
      lowerPercent: f.num(),
      upperPercent: f.num(),
    }),
  ),
});

const toAnalytics = mapper<IntelligenceOutcomeAnalyticsDTO>({
  overall: f.obj(toMetric),
  bySector: f.list(toMetric),
  bySectorCity: f.list(toMetric),
});

export const intelligenceOutcomesApi = {
  outcomeAnalytics() {
    return mapped(
      request("GET", "/api/v1/intelligence/analytics/outcomes"),
      shape({ analytics: f.obj(toAnalytics) }),
    );
  },
};
