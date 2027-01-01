import type { IntelligenceDiscoverySourceDTO, IntelligenceProspectCandidateDTO } from "./intelligence-discovery";

export type IntelligenceProspectMonitoringStatus = "MATCHED" | "NO_MATCH" | "UNAVAILABLE" | "UNSUPPORTED";

export interface IntelligenceProspectMonitoringChangeDTO {
  field: string;
  previousValue: string | null;
  currentValue: string | null;
}

export interface IntelligenceProspectMonitoringDTO {
  prospectId: string;
  lastCheckedAt: string;
  status: IntelligenceProspectMonitoringStatus;
  sources: IntelligenceDiscoverySourceDTO[];
  candidate: IntelligenceProspectCandidateDTO | null;
  changes: IntelligenceProspectMonitoringChangeDTO[];
  changeDetectedAt?: string;
  reviewedAt?: string;
}
