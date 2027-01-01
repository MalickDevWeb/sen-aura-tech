import React from "react";
import { buildProspectContactPlaybook } from "@/domains/intelligence";
import type {
  IntelligenceEvidenceDTO,
  IntelligenceProspectDTO,
  IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { Badge, Card, CardHeader, Notice } from "@/shared/ui";

interface Props {
  prospect: IntelligenceProspectDTO;
  sources: IntelligenceSourceDTO[];
  evidences: IntelligenceEvidenceDTO[];
  loading: boolean;
  sourcesError: string | null;
  evidenceError: string | null;
}

export const ProspectContactPlaybook: React.FC<Props> = ({
  prospect,
  sources,
  evidences,
  loading,
  sourcesError,
  evidenceError,
}) => {
  const plan = buildProspectContactPlaybook(
    { phone: prospect.phone, websiteUrl: prospect.websiteUrl },
    sources.map(({ id, sourceType, url, title, publisher }) => ({
      id,
      type: sourceType,
      url,
      title,
      publisher,
    })),
    evidences,
  );
  const hasResearchError = Boolean(sourcesError || evidenceError);

  return (
    <Card padding="lg">
      <CardHeader
        title="Préparer la prise de contact"
        action={<Badge tone="neutral">Aucun message n’est envoyé</Badge>}
      />
      <p className="mb-4 text-sm text-ink-600">
        Aide de préparation fondée uniquement sur les faits vérifiés et leurs sources. Les besoins restent à confirmer
        avec l’organisation.
      </p>
      {loading ? (
        <p className="text-sm text-ink-600">Chargement des faits vérifiés…</p>
      ) : hasResearchError ? (
        <Notice tone="error">
          Les informations sourcées n’ont pas toutes pu être chargées. Le plan personnalisé est indisponible pour le
          moment. {sourcesError ? `Sources : ${sourcesError} ` : ""}
          {evidenceError ? `Faits : ${evidenceError}` : ""}
        </Notice>
      ) : (
        <div className="space-y-5">
          <section>
            <h3 className="mb-2 font-semibold text-navy-900">Faits vérifiés utilisables</h3>
            {plan.verifiedFacts.length ? (
              <ul className="space-y-3">
                {plan.verifiedFacts.map((fact) => (
                  <li key={fact.id} className="rounded-lg border border-ink-100 p-3">
                    <p className="text-sm text-ink-800">{fact.statement}</p>
                    <p className="mt-2 text-xs text-ink-600">Source vérifiée : {fact.sourceName}</p>
                    {fact.sourceUrl && (
                      <a
                        href={fact.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block break-all text-xs text-navy-800 underline"
                      >
                        Ouvrir la source
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Notice tone="warning">
                Aucun fait vérifié relié à une source n’est disponible. Ne personnalisez pas l’approche à partir
                d’hypothèses ou du score.
              </Notice>
            )}
          </section>

          <section>
            <h3 className="mb-2 font-semibold text-navy-900">Coordonnées à confirmer avant usage</h3>
            {plan.channels.length ? (
              <ul className="space-y-1 text-sm text-ink-700">
                {plan.channels.map((channel) => (
                  <li key={channel.label}>
                    <span className="font-medium">{channel.label} :</span> {channel.value}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-600">Aucune coordonnée n’est enregistrée dans le dossier.</p>
            )}
            <p className="mt-2 text-xs text-ink-500">
              La présence d’une coordonnée dans le dossier ne prouve ni qu’elle est actuelle ni qu’elle est destinée à
              la prospection.
            </p>
          </section>

          <section>
            <h3 className="mb-2 font-semibold text-navy-900">Prochaine étape conseillée</h3>
            <p className="text-sm text-ink-700">{plan.nextStep}</p>
          </section>

          {plan.openingTemplate && (
            <section>
              <h3 className="mb-2 font-semibold text-navy-900">Accroche à adapter manuellement</h3>
              <p className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700">{plan.openingTemplate}</p>
              <p className="mt-2 text-xs text-ink-500">
                Citez une seule information et sa source, demandez si elle est toujours exacte et n’affirmez pas un
                besoin que la personne n’a pas exprimé.
              </p>
            </section>
          )}
        </div>
      )}
    </Card>
  );
};
