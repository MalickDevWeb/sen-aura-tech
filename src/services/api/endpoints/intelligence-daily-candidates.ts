import type { IntelligenceDailyCandidateDTO, IntelligenceProspectCandidateDTO } from "../contract/domains/intelligence";
import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";

const enc = encodeURIComponent;

const toCandidate = mapper<IntelligenceProspectCandidateDTO>({
  id: f.str(),
  name: f.str(),
  category: f.str(),
  city: f.str(),
  address: f.optStr(),
  websiteUrl: f.optStr(),
  phone: f.optStr(),
  sourceUrl: f.str(),
  sourceName: f.str(),
});

const toDailyCandidate = mapper<IntelligenceDailyCandidateDTO>({
  id: f.str(),
  candidate: f.obj(toCandidate),
  strategy: f.obj(
    mapper<IntelligenceDailyCandidateDTO["strategy"]>({
      angle: f.str(),
      rationale: f.str(),
      question: f.str(),
      ouverture: f.str(),
    }),
  ),
  generatedBy: f.oneOf(["CLAUDE", "LOCAL"], "LOCAL"),
  generatedAt: f.date(),
  status: f.oneOf(["A_VALIDER", "IMPORTE", "ECARTE"], "A_VALIDER"),
});

export const intelligenceDailyCandidatesApi = {
  dailyCandidates() {
    return mapped(
      request("GET", "/api/v1/intelligence/discovery/daily-candidates"),
      shape({ candidates: f.list(toDailyCandidate) }),
    );
  },
  dismissDailyCandidate(candidateId: string) {
    return mapped(
      request("PATCH", `/api/v1/intelligence/discovery/daily-candidates/${enc(candidateId)}/dismiss`),
      shape({ candidate: f.obj(toDailyCandidate) }),
    );
  },
  markDailyCandidateImported(candidateId: string) {
    return mapped(
      request("PATCH", `/api/v1/intelligence/discovery/daily-candidates/${enc(candidateId)}/imported`),
      shape({ candidate: f.obj(toDailyCandidate) }),
    );
  },
};
