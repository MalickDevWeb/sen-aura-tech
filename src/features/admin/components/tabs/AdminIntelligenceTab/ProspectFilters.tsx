import React from "react";
import { Search } from "lucide-react";
import { PROSPECT_STATUS_LABELS, type ProspectStatus } from "@/domains/intelligence";
import { INTELLIGENCE_PROSPECT_STATUSES } from "@/services/api/contract/domains/intelligence";
import { Button, Input, Select } from "@/shared/ui";

export interface ProspectFiltersValue {
  search: string;
  city: string;
  status: ProspectStatus | "";
}

interface Props {
  value: ProspectFiltersValue;
  onChange: (value: ProspectFiltersValue) => void;
  onApply: () => void;
  onClear: () => void;
}

const statusOptions = INTELLIGENCE_PROSPECT_STATUSES.map((status) => ({
  value: status,
  label: PROSPECT_STATUS_LABELS[status],
}));

export const ProspectFilters: React.FC<Props> = ({ value, onChange, onApply, onClear }) => (
  <form
    onSubmit={(event) => {
      event.preventDefault();
      onApply();
    }}
    className="mb-4 grid gap-3 md:grid-cols-4"
  >
    <Input
      aria-label="Rechercher un prospect"
      placeholder="Nom, secteur, téléphone…"
      value={value.search}
      onChange={(event) => onChange({ ...value, search: event.target.value })}
    />
    <Input
      aria-label="Filtrer par ville"
      placeholder="Ville"
      value={value.city}
      onChange={(event) => onChange({ ...value, city: event.target.value })}
    />
    <Select
      aria-label="Filtrer par statut"
      value={value.status}
      placeholder="Tous les statuts"
      options={statusOptions}
      onChange={(event) => onChange({ ...value, status: event.target.value as ProspectStatus | "" })}
    />
    <div className="flex gap-2">
      <Button type="submit" variant="outline" icon={<Search className="h-4 w-4" />}>
        Filtrer
      </Button>
      <Button variant="ghost" onClick={onClear}>
        Effacer
      </Button>
    </div>
  </form>
);
