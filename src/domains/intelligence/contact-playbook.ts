import type { CommercialEvidence, Prospect, SourceType } from "./index";

type ContactProspect = Pick<Prospect, "phone" | "websiteUrl">;
type ContactSource = {
  id: string;
  type: SourceType;
  url?: string;
  title?: string;
  publisher?: string;
};
type ContactEvidence = Pick<
  CommercialEvidence,
  "id" | "sourceId" | "claimType" | "statement" | "status" | "verifiedAt" | "verifiedByUserId"
>;

export interface VerifiedContactFact {
  id: string;
  statement: string;
  sourceName: string;
  sourceUrl?: string;
}

export interface ProspectContactChannel {
  label: string;
  value: string;
}

export interface ProspectContactPlaybook {
  verifiedFacts: VerifiedContactFact[];
  channels: ProspectContactChannel[];
  nextStep: string;
  openingTemplate?: string;
}

export function buildProspectContactPlaybook(
  prospect: ContactProspect,
  sources: readonly ContactSource[],
  evidences: readonly ContactEvidence[],
): ProspectContactPlaybook {
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const verifiedFacts = evidences.flatMap((evidence) => {
    if (
      evidence.claimType !== "VERIFIED" ||
      evidence.status !== "VERIFIEE" ||
      !evidence.verifiedAt ||
      !evidence.verifiedByUserId ||
      !evidence.statement.trim()
    ) {
      return [];
    }

    const source = sourceById.get(evidence.sourceId);
    if (!source) return [];

    return [
      {
        id: evidence.id,
        statement: evidence.statement,
        sourceName: source.title?.trim() || source.publisher?.trim() || source.url || "Source enregistrée",
        sourceUrl: source.url,
      },
    ];
  });
  const channels: ProspectContactChannel[] = [];
  if (prospect.websiteUrl?.trim()) {
    channels.push({ label: "Site web indiqué dans le dossier", value: prospect.websiteUrl.trim() });
  }
  if (prospect.phone?.trim()) {
    channels.push({ label: "Téléphone indiqué dans le dossier", value: prospect.phone.trim() });
  }

  return {
    verifiedFacts,
    channels,
    nextStep: !verifiedFacts.length
      ? "Avant toute personnalisation, vérifiez une information publique et rattachez-la à sa source."
      : !channels.length
        ? "Confirmez une coordonnée publique de l'organisation avant de la contacter."
        : "Vérifiez que la coordonnée appartient toujours à l'organisation et que le fait est encore actuel.",
    ...(verifiedFacts.length
      ? {
          openingTemplate:
            "Bonjour, je vous contacte au sujet d’un élément public que notre équipe a vérifié : [reprendre un fait vérifié ci-dessus]. Est-ce toujours exact, et qui serait la bonne personne pour en discuter ?",
        }
      : {}),
  };
}
