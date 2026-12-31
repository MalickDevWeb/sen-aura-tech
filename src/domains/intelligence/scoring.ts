export interface ProspectScore {
  needDigital: number;
  urgency: number;
  offerFit: number;
  evidenceQuality: number;
  accessibility: number;
  total: number;
  explainableFactors: string[];
}

export interface CommercialAnalysis {
  id: string;
  prospectId: string;
  summary: string;
  likelyNeeds: string[];
  opportunities: string[];
  risks: string[];
  score: ProspectScore;
  humanValidated: boolean;
  validatedAt?: string;
  validatedByUserId?: string;
  createdAt: string;
}

function boundedScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function scoreProspect(input: {
  needDigital: number;
  urgency: number;
  offerFit: number;
  evidenceQuality: number;
  accessibility: number;
  evidenceFactors?: string[];
}): ProspectScore {
  const needDigital = boundedScore(input.needDigital);
  const urgency = boundedScore(input.urgency);
  const offerFit = boundedScore(input.offerFit);
  const evidenceQuality = boundedScore(input.evidenceQuality);
  const accessibility = boundedScore(input.accessibility);
  const total = boundedScore(
    needDigital * 0.3 + urgency * 0.15 + offerFit * 0.25 + evidenceQuality * 0.2 + accessibility * 0.1,
  );
  return {
    needDigital,
    urgency,
    offerFit,
    evidenceQuality,
    accessibility,
    total,
    explainableFactors: input.evidenceFactors ?? [],
  };
}
