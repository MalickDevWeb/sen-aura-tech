import React from "react";
import { ExternalLink, MapPin, Plus } from "lucide-react";
import { suggestCommercialProjects } from "@/domains/intelligence";
import type { IntelligenceProspectCandidateDTO } from "@/services/api/contract/domains/intelligence";
import { Button } from "@/shared/ui";

interface Props {
  candidate: IntelligenceProspectCandidateDTO;
  imported: boolean;
  prospectAlreadyCreated: boolean;
  pending: boolean;
  onImport: (candidate: IntelligenceProspectCandidateDTO) => void;
}

export const ProspectDiscoveryResult: React.FC<Props> = ({
  candidate,
  imported,
  prospectAlreadyCreated,
  pending,
  onImport,
}) => (
  <li className="rounded-xl border border-ink-100 p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="font-semibold text-navy-900">{candidate.name}</h3>
        <p className="mt-1 text-xs font-medium text-amber-800">Vérification : à faire avant toute prise de contact</p>
        <p className="mt-1 text-sm text-ink-600">
          {candidate.category} · {candidate.city}
        </p>
        {candidate.address && (
          <p className="mt-1 inline-flex items-center gap-1 text-sm text-ink-600">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {candidate.address}
          </p>
        )}
        {candidate.phone && (
          <p className="mt-1 text-sm text-ink-600">
            Téléphone indiqué : {candidate.phone} · à vérifier avant son enregistrement ou son usage
          </p>
        )}
        {candidate.websiteUrl && (
          <a
            href={candidate.websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 break-all text-sm text-navy-800 underline"
          >
            Site indiqué <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
        <a
          href={candidate.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block break-all text-xs text-ink-600 underline"
        >
          Voir la source : {candidate.sourceName ?? "source publique"}
        </a>
        <div className="mt-3 rounded-lg bg-ink-50 p-3">
          <p className="text-xs font-semibold text-navy-900">Pistes à discuter — besoins non confirmés</p>
          <ul className="mt-2 space-y-2">
            {suggestCommercialProjects(candidate.category).map((idea) => (
              <li key={idea.service}>
                <p className="text-sm font-medium text-ink-800">{idea.service}</p>
                <p className="text-xs text-ink-600">{idea.reasonToExplore}</p>
                <p className="text-xs text-ink-600">À demander : {idea.questionToValidate}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Button
        size="sm"
        variant={imported ? "ghost" : "outline"}
        loading={pending}
        disabled={imported || pending}
        icon={<Plus className="h-4 w-4" />}
        onClick={() => onImport(candidate)}
      >
        {imported ? "Ajouté" : prospectAlreadyCreated ? "Réessayer la source" : "Ajouter comme prospect"}
      </Button>
    </div>
  </li>
);
