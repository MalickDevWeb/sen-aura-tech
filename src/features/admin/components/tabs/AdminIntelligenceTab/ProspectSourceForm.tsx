import React, { useState } from "react";
import { Plus } from "lucide-react";
import type { SourceType } from "@/domains/intelligence";
import {
  intelligenceSourceCreateSchema,
  INTELLIGENCE_SOURCE_TYPES,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Button, Input, Notice, Select, Textarea } from "@/shared/ui";

interface Props {
  prospectId: string;
  onCreated: () => void;
}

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
const SOURCE_OPTIONS = INTELLIGENCE_SOURCE_TYPES.map((type) => ({ value: type, label: SOURCE_LABELS[type] }));
const EMPTY_SOURCE = { type: "MANUAL" as SourceType, url: "", title: "", excerpt: "", publisher: "", publishedAt: "" };

export const ProspectSourceForm: React.FC<Props> = ({ prospectId, onCreated }) => {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY_SOURCE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = intelligenceSourceCreateSchema.safeParse({
      ...values,
      publishedAt: values.publishedAt ? new Date(values.publishedAt).toISOString() : "",
      accessedAt: new Date().toISOString(),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifiez les champs de la source.");
      return;
    }
    setSaving(true);
    const result = await intelligenceApi.createSource(prospectId, parsed.data);
    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "La source n'a pas pu être enregistrée.");
      return;
    }
    setValues(EMPTY_SOURCE);
    setOpen(false);
    onCreated();
  };

  return (
    <div>
      {!open ? (
        <Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          Ajouter une source
        </Button>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-3 rounded-xl border border-ink-100 bg-ink-50 p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Select
              label="Type de source"
              value={values.type}
              options={SOURCE_OPTIONS}
              onChange={(event) => setValues({ ...values, type: event.target.value as SourceType })}
            />
            <Input
              label="URL publique (facultative)"
              type="url"
              placeholder="https://..."
              value={values.url}
              onChange={(event) => setValues({ ...values, url: event.target.value })}
            />
            <Input
              label="Titre"
              value={values.title}
              onChange={(event) => setValues({ ...values, title: event.target.value })}
              maxLength={300}
            />
            <Input
              label="Éditeur ou auteur"
              value={values.publisher}
              onChange={(event) => setValues({ ...values, publisher: event.target.value })}
              maxLength={200}
            />
            <Input
              label="Date de publication"
              type="datetime-local"
              value={values.publishedAt}
              onChange={(event) => setValues({ ...values, publishedAt: event.target.value })}
            />
          </div>
          <Textarea
            label="Extrait pertinent"
            value={values.excerpt}
            onChange={(event) => setValues({ ...values, excerpt: event.target.value })}
            maxLength={4000}
            rows={3}
          />
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={saving} icon={<Plus className="h-4 w-4" />}>
              Enregistrer la source
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
