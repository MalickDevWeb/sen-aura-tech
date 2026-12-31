/** API Intelligence : prospects commerciaux, sources publiques et preuves vérifiables. */
import {
  INTELLIGENCE_CLAIM_TYPES,
  INTELLIGENCE_CONFIDENCE_LEVELS,
  INTELLIGENCE_EVIDENCE_STATUSES,
  INTELLIGENCE_PROSPECT_STATUSES,
  INTELLIGENCE_SOURCE_TYPES,
  type IntelligenceEvidenceCreateInput,
  type IntelligenceEvidenceDTO,
  type IntelligenceProspectCreateInput,
  type IntelligenceProspectDTO,
  type IntelligenceProspectQuery,
  type IntelligenceSourceCreateInput,
  type IntelligenceSourceDTO,
} from "../contract/domains/intelligence";
import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";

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

export const intelligenceApi = {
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
