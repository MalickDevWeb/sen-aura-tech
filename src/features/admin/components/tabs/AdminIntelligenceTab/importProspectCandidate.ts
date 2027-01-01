import {
  normalizeProspectName,
  normalizeProspectPhone,
  normalizeProspectUrl,
  type SourceType,
} from "@/domains/intelligence";
import type { IntelligenceProspectCandidateDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceProspectCreateSchema } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";

interface ImportResult {
  prospectId?: string;
  created: boolean;
  sourceSaved: boolean;
  alreadyLinked?: boolean;
  error?: string;
}

export async function importProspectCandidate(
  candidate: IntelligenceProspectCandidateDTO,
  sourceAccessedAt: string,
  knownProspectId?: string,
): Promise<ImportResult> {
  const sourceName = candidate.sourceName?.trim() || "Source publique";
  const sourceType: SourceType =
    sourceName === "OpenStreetMap" ? "OPENSTREETMAP" : sourceName === "Google Places" ? "GOOGLE_PLACES" : "OTHER";
  let prospectId = knownProspectId;
  let created = false;

  if (!prospectId) {
    const existingResult = await intelligenceApi.list({
      search: candidate.name,
      city: candidate.city,
      limit: 100,
    });
    if (!existingResult.ok || !existingResult.data) {
      return {
        created,
        sourceSaved: false,
        error: existingResult.error ?? "Impossible de vérifier si cette entreprise est déjà enregistrée.",
      };
    }
    prospectId = existingResult.data.prospects.find(
      (prospect) =>
        (normalizeProspectName(prospect.name) === normalizeProspectName(candidate.name) &&
          normalizeProspectName(prospect.city ?? "") === normalizeProspectName(candidate.city)) ||
        (!!candidate.phone &&
          !!prospect.phone &&
          normalizeProspectPhone(prospect.phone) === normalizeProspectPhone(candidate.phone)) ||
        (!!candidate.websiteUrl &&
          !!prospect.websiteUrl &&
          normalizeProspectUrl(prospect.websiteUrl) === normalizeProspectUrl(candidate.websiteUrl)),
    )?.id;
  }

  if (!prospectId) {
    const parsed = intelligenceProspectCreateSchema.safeParse({
      name: candidate.name,
      sector: candidate.category,
      city: candidate.city,
      address: candidate.address ?? "",
      websiteUrl: candidate.websiteUrl?.startsWith("https://") ? candidate.websiteUrl : "",
    });
    if (!parsed.success) {
      return {
        created,
        sourceSaved: false,
        error: `La fiche « ${candidate.name} » doit être vérifiée avant son import : ${
          parsed.error.issues[0]?.message ?? "donnée invalide"
        }`,
      };
    }

    const prospectResult = await intelligenceApi.create(parsed.data);
    if (!prospectResult.ok || !prospectResult.data) {
      return {
        created,
        sourceSaved: false,
        error: prospectResult.error ?? `Le prospect « ${candidate.name} » n'a pas pu être créé.`,
      };
    }
    prospectId = prospectResult.data.prospect.id;
    created = true;
  }

  const sourcesResult = await intelligenceApi.sources(prospectId);
  if (!sourcesResult.ok || !sourcesResult.data) {
    return {
      prospectId,
      created,
      sourceSaved: false,
      error: sourcesResult.error ?? "Impossible de vérifier les sources déjà associées à ce prospect.",
    };
  }
  if (
    sourcesResult.data.sources.some(
      (source) => normalizeProspectUrl(source.url) === normalizeProspectUrl(candidate.sourceUrl),
    )
  ) {
    return { prospectId, created, sourceSaved: true, alreadyLinked: true };
  }

  const sourceResult = await intelligenceApi.createSource(prospectId, {
    type: sourceType,
    url: candidate.sourceUrl,
    title: `Résultat ${sourceName} — ${candidate.name}`,
    excerpt: `Candidat issu d'une recherche publique via ${sourceName}; l'activité et les informations restent à vérifier.`,
    publisher: sourceName,
    accessedAt: sourceAccessedAt,
  });
  if (!sourceResult.ok || !sourceResult.data) {
    return {
      prospectId,
      created,
      sourceSaved: false,
      error:
        sourceResult.error ??
        `Le prospect « ${candidate.name} » existe, mais sa source n'a pas été enregistrée. Réessayez depuis son dossier.`,
    };
  }

  return { prospectId, created, sourceSaved: true };
}
