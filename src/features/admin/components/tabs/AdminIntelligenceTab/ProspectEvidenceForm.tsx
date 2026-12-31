import React, { useState } from "react";
import { Plus } from "lucide-react";
import type { CommercialEvidence, SourceType } from "@/domains/intelligence";
import {
  intelligenceEvidenceCreateSchema,
  INTELLIGENCE_CLAIM_TYPES,
  INTELLIGENCE_CONFIDENCE_LEVELS,
  INTELLIGENCE_EVIDENCE_STATUSES,
  type IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Button, Notice, Select, Textarea } from "@/shared/ui";

interface Props {
  prospectId: string;
  sources: IntelligenceSourceDTO[];
  onCreated: () => void;
}

const CLAIM_LABELS: Record<CommercialEvidence["claimType"], string> = {
  FACT: "Information trouvée",
  HYPOTHESIS: "Hypothèse commerciale",
  VERIFIED: "Fait vérifié par l'équipe",
};
const STATUS_LABELS: Record<CommercialEvidence["status"], string> = {
  A_VERIFIER: "À vérifier",
  VERIFIEE: "Vérifiée",
  CONTRADICTOIRE: "Contradictoire",
};
const CONFIDENCE_LABELS: Record<CommercialEvidence["confidence"], string> = {
  LOW: "Faible",
  MEDIUM: "Moyenne",
  HIGH: "Élevée",
};
const SOURCE_LABELS: Record<SourceType, string> = {
  OFFICIAL_SITE: "Site officiel",
  PUBLIC_DIRECTORY: "Annuaire public",
  NEWS: "Actualité",
  SOCIAL_NETWORK: "Réseau social",
  CSV_IMPORT: "Import CSV",
  MANUAL: "Saisie manuelle",
  GOOGLE_PLACES: "Google Places",
  OPENSTREETMAP: "OpenStreetMap",
  OTHER: "Autre",
};
const EMPTY_EVIDENCE = {
  sourceId: "",
  claimType: "FACT" as CommercialEvidence["claimType"],
  statement: "",
  status: "A_VERIFIER" as CommercialEvidence["status"],
  confidence: "MEDIUM" as CommercialEvidence["confidence"],
};

export const ProspectEvidenceForm: React.FC<Props> = ({ prospectId, sources, onCreated }) => {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY_EVIDENCE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sourceOptions = sources.map((source) => ({
    value: source.id,
    label: source.title || source.url || `${SOURCE_LABELS[source.sourceType]} · ${source.id.slice(0, 8)}`,
  }));

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = intelligenceEvidenceCreateSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifiez les champs de la preuve.");
      return;
    }
    setSaving(true);
    const result = await intelligenceApi.createEvidence(prospectId, parsed.data);
    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "La preuve n'a pas pu être enregistrée.");
      return;
    }
    setValues(EMPTY_EVIDENCE);
    setOpen(false);
    onCreated();
  };

  if (!sources.length) {
    return <p className="text-sm text-ink-600">Ajoutez d’abord une source pour pouvoir lui rattacher une preuve.</p>;
  }

  return (
    <div>
      {!open ? (
        <Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Ajouter une preuve
        </Button>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-3 rounded-xl border border-ink-100 bg-ink-50 p-4">
          <Select
            label="Source liée"
            value={values.sourceId}
            placeholder="Choisir une source"
            options={sourceOptions}
            onChange={(event) => setValues({ ...values, sourceId: event.target.value })}
            required
          />
          <div className="grid gap-3 md:grid-cols-3">
            <Select
              label="Nature de l'information"
              value={values.claimType}
              options={INTELLIGENCE_CLAIM_TYPES.map((type) => ({ value: type, label: CLAIM_LABELS[type] }))}
              onChange={(event) => {
                const claimType = event.target.value as CommercialEvidence["claimType"];
                setValues({
                  ...values,
                  claimType,
                  status: claimType === "VERIFIED" ? "VERIFIEE" : values.status,
                });
              }}
            />
            <Select
              label="État de vérification"
              value={values.status}
              options={(values.claimType === "VERIFIED" ? ["VERIFIEE"] : INTELLIGENCE_EVIDENCE_STATUSES).map(
                (status) => ({ value: status, label: STATUS_LABELS[status] }),
              )}
              onChange={(event) => setValues({ ...values, status: event.target.value as typeof values.status })}
            />
            <Select
              label="Niveau de confiance"
              value={values.confidence}
              options={INTELLIGENCE_CONFIDENCE_LEVELS.map((confidence) => ({
                value: confidence,
                label: CONFIDENCE_LABELS[confidence],
              }))}
              onChange={(event) => setValues({ ...values, confidence: event.target.value as typeof values.confidence })}
            />
          </div>
          {values.claimType === "VERIFIED" && (
            <Notice tone="warning">
              Le statut « vérifiée » signifie qu’un membre de l’équipe a contrôlé cette information. La date et le
              responsable sont enregistrés par le serveur.
            </Notice>
          )}
          <Textarea
            label="Information ou affirmation"
            value={values.statement}
            onChange={(event) => setValues({ ...values, statement: event.target.value })}
            minLength={3}
            maxLength={4000}
            required
            rows={3}
          />
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={saving} icon={<Plus className="h-4 w-4" />}>
              Enregistrer la preuve
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
