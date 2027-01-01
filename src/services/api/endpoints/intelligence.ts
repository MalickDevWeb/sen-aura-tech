/** API Intelligence : prospects commerciaux, sources publiques et preuves vérifiables. */
import {
  INTELLIGENCE_CLAIM_TYPES,
  INTELLIGENCE_CONFIDENCE_LEVELS,
  INTELLIGENCE_EVIDENCE_STATUSES,
  INTELLIGENCE_PROSPECT_STATUSES,
  INTELLIGENCE_SOURCE_TYPES,
  type IntelligenceEvidenceCreateInput,
  type IntelligenceEvidenceDTO,
  type IntelligenceActivityCreateInput,
  type IntelligenceProspectActivityDTO,
  type IntelligenceProspectAnalysisDTO,
  type IntelligenceNextActionInput,
  type IntelligenceProspectCreateInput,
  type IntelligenceProspectDTO,
  type IntelligenceProspectStatisticsDTO,
  type IntelligenceProspectQuery,
  type IntelligenceSourceCreateInput,
  type IntelligenceSourceDTO,
} from "../contract/domains/intelligence";
import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";
import { discoverIntelligence } from "./intelligence-discovery";
import { intelligenceDailyCandidatesApi } from "./intelligence-daily-candidates";
import { intelligenceMonitoringApi } from "./intelligence-monitoring";
import { intelligenceOutcomesApi } from "./intelligence-outcomes";

const PROSPECTS = "/api/v1/intelligence/prospects";
const enc = encodeURIComponent;

const toProspect = mapper<IntelligenceProspectDTO>({
  id: f.str(),
  name: f.str(),
  sector: f.optStr(),
  city: f.optStr(),
  address: f.optStr(),
  websiteUrl: f.optStr(),
  phone: f.optStr(),
  status: f.oneOf(INTELLIGENCE_PROSPECT_STATUSES, "NOUVEAU"),
  nextAction: f.optStr(),
  nextActionAt: f.optDate(),
  ownerUserId: f.optStr(),
  createdAt: f.date(),
  updatedAt: f.date(),
});

const toSource = mapper<IntelligenceSourceDTO>({
  id: f.str(),
  prospectId: f.str(),
  sourceType: f.oneOf(INTELLIGENCE_SOURCE_TYPES, "OTHER"),
  url: f.optStr(),
  title: f.optStr(),
  excerpt: f.optStr(),
  publisher: f.optStr(),
  publishedAt: f.optDate(),
  accessedAt: f.date(),
});

const toEvidence = mapper<IntelligenceEvidenceDTO>({
  id: f.str(),
  prospectId: f.str(),
  sourceId: f.str(),
  claimType: f.oneOf(INTELLIGENCE_CLAIM_TYPES, "FACT"),
  statement: f.str(),
  status: f.oneOf(INTELLIGENCE_EVIDENCE_STATUSES, "A_VERIFIER"),
  confidence: f.oneOf(INTELLIGENCE_CONFIDENCE_LEVELS, "LOW"),
  recordedAt: f.date(),
  verifiedAt: f.optDate(),
  verifiedByUserId: f.optStr(),
});

const toActivity = mapper<IntelligenceProspectActivityDTO>({
  id: f.str(),
  prospectId: f.str(),
  actorUserId: f.optStr(),
  activityType: f.oneOf(
    ["STATUS_CHANGE", "NEXT_ACTION", "CALL", "EMAIL", "MEETING", "NOTE", "QUOTE", "PAYMENT"],
    "NOTE",
  ),
  title: f.str(),
  occurredAt: f.date(),
  detail: f.optStr(),
});

const toScoreFactor = mapper<IntelligenceProspectAnalysisDTO["scoreBreakdown"][number]>({
  name: f.str(),
  score: f.num(),
  weight: f.num(),
  rationale: f.str(),
});

const toAnalysis = mapper<IntelligenceProspectAnalysisDTO>({
  id: f.str(),
  prospectId: f.str(),
  summary: f.str(),
  likelyNeeds: f.strList(),
  opportunities: f.strList(),
  risks: f.strList(),
  score: f.num(),
  scoreBreakdown: f.list(toScoreFactor),
  reliabilityScore: f.optNum(),
  verifiedEvidenceCount: f.optNum(),
  totalEvidenceCount: f.optNum(),
  humanValidated: f.bool(),
  validatedAt: f.optDate(),
  validatedByUserId: f.optStr(),
  createdAt: f.date(),
});

const toStatusCounts = mapper<IntelligenceProspectStatisticsDTO["byStatus"]>({
  NOUVEAU: f.num(),
  QUALIFIE: f.num(),
  CONTACTE: f.num(),
  RENDEZ_VOUS: f.num(),
  DEVIS: f.num(),
  GAGNE: f.num(),
  PERDU: f.num(),
});

const toStatistics = mapper<IntelligenceProspectStatisticsDTO>({
  total: f.num(),
  byStatus: f.obj(toStatusCounts),
});

export const intelligenceApi = {
  ...intelligenceMonitoringApi,
  ...intelligenceDailyCandidatesApi,
  ...intelligenceOutcomesApi,
  changeStatus(prospectId: string, status: IntelligenceProspectDTO["status"]) {
    return mapped(
      request("PATCH", `${PROSPECTS}/${enc(prospectId)}/status`, { body: { status } }),
      shape({ prospect: f.obj(toProspect) }),
    );
  },
  statistics() {
    return mapped(request("GET", `${PROSPECTS}/statistics`), shape({ statistics: f.obj(toStatistics) }));
  },
  scheduleNextAction(prospectId: string, input: IntelligenceNextActionInput) {
    return mapped(
      request("PATCH", `${PROSPECTS}/${enc(prospectId)}/next-action`, { body: input }),
      shape({ prospect: f.obj(toProspect) }),
    );
  },
  activities(prospectId: string) {
    return mapped(
      request("GET", `${PROSPECTS}/${enc(prospectId)}/activities`),
      shape({ activities: f.list(toActivity) }),
    );
  },
  createActivity(prospectId: string, input: IntelligenceActivityCreateInput) {
    return mapped(
      request("POST", `${PROSPECTS}/${enc(prospectId)}/activities`, { body: input }),
      shape({ activity: f.obj(toActivity) }),
    );
  },
  analyses(prospectId: string) {
    return mapped(request("GET", `${PROSPECTS}/${enc(prospectId)}/analyses`), shape({ analyses: f.list(toAnalysis) }));
  },
  generateAnalysis(prospectId: string) {
    return mapped(
      request("POST", `${PROSPECTS}/${enc(prospectId)}/analyses`, { body: {} }),
      shape({ analysis: f.obj(toAnalysis) }),
    );
  },
  validateAnalysis(prospectId: string, analysisId: string, humanValidated: boolean) {
    return mapped(
      request("PATCH", `${PROSPECTS}/${enc(prospectId)}/analyses/${enc(analysisId)}/validation`, {
        body: { humanValidated },
      }),
      shape({ analysis: f.obj(toAnalysis) }),
    );
  },
  discover: discoverIntelligence,
  list(query: IntelligenceProspectQuery = {}) {
    return mapped(
      request("GET", PROSPECTS, { query: { ...query } }),
      shape({ prospects: f.list(toProspect), total: f.num() }),
    );
  },
  create(input: IntelligenceProspectCreateInput) {
    return mapped(request("POST", PROSPECTS, { body: input }), shape({ prospect: f.obj(toProspect) }));
  },
  sources(prospectId: string) {
    return mapped(request("GET", `${PROSPECTS}/${enc(prospectId)}/sources`), shape({ sources: f.list(toSource) }));
  },
  createSource(prospectId: string, input: IntelligenceSourceCreateInput) {
    return mapped(
      request("POST", `${PROSPECTS}/${enc(prospectId)}/sources`, { body: input }),
      shape({ source: f.obj(toSource) }),
    );
  },
  evidences(prospectId: string) {
    return mapped(
      request("GET", `${PROSPECTS}/${enc(prospectId)}/evidences`),
      shape({ evidences: f.list(toEvidence) }),
    );
  },
  createEvidence(prospectId: string, input: IntelligenceEvidenceCreateInput) {
    return mapped(
      request("POST", `${PROSPECTS}/${enc(prospectId)}/evidences`, { body: input }),
      shape({ evidence: f.obj(toEvidence) }),
    );
  },
};
