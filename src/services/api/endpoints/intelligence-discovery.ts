import type {
  IntelligenceDiscoveryResultDTO,
  IntelligenceDiscoverySearchInput,
  IntelligenceDiscoverySourceDTO,
  IntelligenceProspectCandidateDTO,
} from "../contract/domains/intelligence";
import { request } from "../transport";
import { f, mapped, mapper } from "../mappers/core";

const toCandidate = mapper<IntelligenceProspectCandidateDTO>({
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

const toDiscoverySource = mapper<IntelligenceDiscoverySourceDTO>({
  sourceName: f.str(),
  status: f.oneOf(["AVAILABLE", "CONFIGURATION_REQUIRED", "UNAVAILABLE"], "UNAVAILABLE"),
  resultCount: f.num(),
});

const toDiscoveryResult = mapper<IntelligenceDiscoveryResultDTO>({
  candidates: f.list(toCandidate),
  sources: f.list(toDiscoverySource),
  searchedAt: f.date(),
  attribution: f.str(),
});

export function discoverIntelligence(input: IntelligenceDiscoverySearchInput) {
  return mapped(
    request("POST", "/api/v1/intelligence/discovery", { body: input, timeoutMs: 40_000 }),
    toDiscoveryResult,
  );
}
