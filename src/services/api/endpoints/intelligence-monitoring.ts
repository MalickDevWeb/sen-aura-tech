import type { IntelligenceProspectMonitoringDTO } from "../contract/domains/intelligence";
import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";

const PROSPECTS = "/api/v1/intelligence/prospects";
const enc = encodeURIComponent;

const toMonitoringSource = mapper<IntelligenceProspectMonitoringDTO["sources"][number]>({
  sourceName: f.str(),
  status: f.oneOf(["AVAILABLE", "CONFIGURATION_REQUIRED", "UNAVAILABLE"], "UNAVAILABLE"),
  resultCount: f.num(),
});

const toMonitoringCandidate = mapper<NonNullable<IntelligenceProspectMonitoringDTO["candidate"]>>({
  id: f.str(),
  name: f.str(),
  category: f.str(),
  city: f.str(),
  address: f.optStr(),
  websiteUrl: f.optStr(),
  phone: f.optStr(),
  sourceUrl: f.str(),
  sourceName: f.optStr(),
});

const toMonitoringChange = mapper<IntelligenceProspectMonitoringDTO["changes"][number]>({
  field: f.str(),
  previousValue: f.nullableStr(),
  currentValue: f.nullableStr(),
});

const toMonitoring = mapper<IntelligenceProspectMonitoringDTO>({
  prospectId: f.str(),
  lastCheckedAt: f.date(),
  status: f.oneOf(["MATCHED", "NO_MATCH", "UNAVAILABLE", "UNSUPPORTED"], "UNAVAILABLE"),
  sources: f.list(toMonitoringSource),
  candidate: f.nullable(toMonitoringCandidate),
  changes: f.list(toMonitoringChange),
  changeDetectedAt: f.optDate(),
  reviewedAt: f.optDate(),
});

export const intelligenceMonitoringApi = {
  monitoring(prospectId: string) {
    return mapped(
      request("GET", `${PROSPECTS}/${enc(prospectId)}/monitoring`),
      shape({ monitoring: f.nullable(toMonitoring) }),
    );
  },
  reviewMonitoring(prospectId: string) {
    return mapped(
      request("PATCH", `${PROSPECTS}/${enc(prospectId)}/monitoring/review`),
      shape({ monitoring: f.obj(toMonitoring) }),
    );
  },
};
