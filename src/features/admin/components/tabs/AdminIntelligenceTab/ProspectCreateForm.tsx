import React, { useState } from "react";
import { Plus } from "lucide-react";
import { intelligenceProspectCreateSchema } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Button, Input, Notice } from "@/shared/ui";

interface Props {
  onCancel: () => void;
  onCreated: (name: string) => void;
}

const EMPTY_PROSPECT = {
  name: "",
  sector: "",
  city: "",
  address: "",
  websiteUrl: "",
  phone: "",
  nextAction: "",
  nextActionAt: "",
};

export const ProspectCreateForm: React.FC<Props> = ({ onCancel, onCreated }) => {
  const [values, setValues] = useState(EMPTY_PROSPECT);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = intelligenceProspectCreateSchema.safeParse({
      ...values,
      nextActionAt: values.nextActionAt ? new Date(values.nextActionAt).toISOString() : "",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifiez les champs du formulaire.");
      return;
    }

    setCreating(true);
    const result = await intelligenceApi.create(parsed.data);
    setCreating(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "Le prospect n'a pas pu être créé.");
      return;
    }
    onCreated(result.data.prospect.name);
  };

  const update = (field: keyof typeof EMPTY_PROSPECT, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  return (
    <form onSubmit={submit} className="mb-6 rounded-2xl border border-ink-100 bg-ink-50 p-4 lg:p-5">
      <h3 className="mb-4 text-[16px] font-bold text-navy-900">Ajouter un prospect</h3>
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Input
          label="Nom de l'entreprise"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          required
          minLength={2}
          maxLength={160}
        />
        <Input
          label="Secteur"
          value={values.sector}
          onChange={(event) => update("sector", event.target.value)}
          maxLength={200}
        />
        <Input
          label="Ville"
          value={values.city}
          onChange={(event) => update("city", event.target.value)}
          maxLength={80}
        />
        <Input
          label="Adresse"
          value={values.address}
          onChange={(event) => update("address", event.target.value)}
          maxLength={300}
        />
        <Input
          label="Site web (HTTPS)"
          type="url"
          placeholder="https://exemple.sn"
          value={values.websiteUrl}
          onChange={(event) => update("websiteUrl", event.target.value)}
        />
        <Input
          label="Téléphone"
          type="tel"
          placeholder="+221 77 123 45 67"
          value={values.phone}
          onChange={(event) => update("phone", event.target.value)}
        />
        <Input
          label="Prochaine action"
          value={values.nextAction}
          onChange={(event) => update("nextAction", event.target.value)}
          maxLength={200}
        />
        <Input
          label="Date de la prochaine action"
          type="datetime-local"
          value={values.nextActionAt}
          onChange={(event) => update("nextActionAt", event.target.value)}
        />
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" loading={creating} icon={<Plus className="h-4 w-4" />}>
          Créer le prospect
        </Button>
      </div>
    </form>
  );
};
