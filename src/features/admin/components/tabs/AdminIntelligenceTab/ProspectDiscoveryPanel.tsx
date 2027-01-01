import React, { useState } from "react";
import { Search } from "lucide-react";
import {
  INTELLIGENCE_DISCOVERY_CATEGORIES,
  INTELLIGENCE_DISCOVERY_CITIES,
  INTELLIGENCE_DISCOVERY_SCOPE,
  intelligenceDiscoverySearchSchema,
  type IntelligenceDiscoveryCategory,
  type IntelligenceDiscoverySourceDTO,
  type IntelligenceProspectCandidateDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Button, Card, CardHeader, Notice, Select } from "@/shared/ui";
import { ProspectDiscoveryResult } from "./ProspectDiscoveryResult";
import { ProspectDiscoveryScopeFields } from "./ProspectDiscoveryScopeFields";
import { importProspectCandidate } from "./importProspectCandidate";

interface Props {
  onImported: () => void;
}

const CATEGORY_LABELS: Record<IntelligenceDiscoveryCategory, string> = {
  COMMERCE: "Commerces et boutiques",
  RESTAURANT: "Restaurants et cafés",
  HOTEL: "Hôtels et hébergements",
  EDUCATION: "Écoles et centres de formation",
  BUREAU: "Bureaux et cabinets",
  CONSTRUCTION: "Construction",
  TRANSPORT: "Transport",
  LOGISTIQUE: "Logistique",
};

const CATEGORY_OPTIONS = INTELLIGENCE_DISCOVERY_CATEGORIES.map((category) => ({
  value: category,
  label: CATEGORY_LABELS[category],
}));
const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectDiscoveryPanel: React.FC<Props> = ({ onImported }) => {
  const [department, setDepartment] = useState<"Thiès" | "Mbour" | "Tivaouane">("Thiès");
  const [city, setCity] = useState<(typeof INTELLIGENCE_DISCOVERY_CITIES)[number]>("Thiès");
  const [category, setCategory] = useState<IntelligenceDiscoveryCategory>("COMMERCE");
  const [candidates, setCandidates] = useState<IntelligenceProspectCandidateDTO[]>([]);
  const [sources, setSources] = useState<IntelligenceDiscoverySourceDTO[]>([]);
  const [searchedAt, setSearchedAt] = useState("");
  const [attribution, setAttribution] = useState("");
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [createdProspectIds, setCreatedProspectIds] = useState<Record<string, string>>({});
  const [sourceSavedIds, setSourceSavedIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const search = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setCandidates([]);
    setSources([]);
    setSearchedAt("");
    setAttribution("");
    setSearched(false);
    const parsed = intelligenceDiscoverySearchSchema.safeParse({ city, category, limit: 20 });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vérifiez les filtres de recherche.");
      return;
    }
    setSearching(true);
    const result = await intelligenceApi.discover(parsed.data);
    setSearching(false);
    setSearched(true);
    if (!result.ok || !result.data) {
      setCandidates([]);
      setSources([]);
      setSearchedAt("");
      setAttribution("");
      setError(result.error ?? "La recherche publique n'a pas abouti. Réessayez plus tard.");
      return;
    }
    if (!result.data.searchedAt) {
      setCandidates([]);
      setSources(result.data.sources);
      setError("La date de lancement de la recherche est absente; les résultats ne peuvent pas être conservés.");
      return;
    }
    setCandidates(result.data.candidates);
    setSources(result.data.sources);
    setSearchedAt(result.data.searchedAt);
    setAttribution(result.data.attribution);
  };

  const importCandidate = async (candidate: IntelligenceProspectCandidateDTO) => {
    setError(null);
    setNotice(null);
    if (!searchedAt) {
      setError("La date de recherche est manquante; relancez la recherche avant l'import.");
      return;
    }
    setImportingId(candidate.id);
    const result = await importProspectCandidate(candidate, searchedAt, createdProspectIds[candidate.id]);
    setImportingId(null);
    const prospectId = result.prospectId;
    if (prospectId) {
      setCreatedProspectIds((current) => ({ ...current, [candidate.id]: prospectId }));
    }
    if (result.created) onImported();
    if (!result.sourceSaved) {
      setError(result.error ?? "Le prospect ou sa source n'a pas pu être enregistré.");
      return;
    }
    setSourceSavedIds((current) => new Set(current).add(candidate.id));
    setNotice(
      result.alreadyLinked
        ? `La source ${candidate.sourceName ?? "publique"} de « ${candidate.name} » est déjà associée à son dossier.`
        : `« ${candidate.name} » a été ajouté avec sa source ${candidate.sourceName ?? "publique"}.`,
    );
  };
  return (
    <Card padding="lg" className="mb-5">
      <CardHeader title="Découvrir des entreprises" />
      <Notice tone="info" className="mb-4">
        {INTELLIGENCE_DISCOVERY_SCOPE.label}. La génération quotidienne conserve son calendrier actuel.
      </Notice>
      <p className="mb-4 text-sm text-ink-600">
        Recherche publique agrégée via OpenStreetMap et Wikidata, avec Google Places, Bing ou Brave seulement lorsque
        leurs clés sont configurées. Les fournisseurs facultatifs peuvent appliquer des quotas ou des frais. Les fiches
        peuvent être incomplètes ou anciennes : vérifiez chaque source avant toute prise de contact. Les téléphones
        trouvés ne sont pas enregistrés automatiquement.
      </p>
      <form onSubmit={search} className="mb-5 grid gap-3 md:grid-cols-5">
        <ProspectDiscoveryScopeFields
          department={department}
          city={city}
          onDepartmentChange={(nextDepartment) => {
            setDepartment(nextDepartment);
            setCity(nextDepartment === "Thiès" ? "Thiès" : nextDepartment === "Mbour" ? "Mbour" : "Tivaouane");
          }}
          onCityChange={setCity}
        />
        <Select
          label="Secteur"
          value={category}
          options={CATEGORY_OPTIONS}
          onChange={(event) => setCategory(event.target.value as IntelligenceDiscoveryCategory)}
        />
        <div className="flex items-end">
          <Button type="submit" loading={searching} icon={<Search className="h-4 w-4" />}>
            Rechercher
          </Button>
        </div>
      </form>
      {notice && (
        <Notice tone="success" className="mb-4">
          {notice}
        </Notice>
      )}
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      {searchedAt && (
        <p className="mb-3 text-xs text-ink-600">
          Recherche lancée le {formatDate(searchedAt)}. Les informations affichées restent à vérifier.
        </p>
      )}
      {!!sources.length && (
        <ul className="mb-4 space-y-1 text-xs text-ink-600" aria-label="État des sources de recherche">
          {sources.map((source) => {
            const state =
              source.status === "AVAILABLE"
                ? `interrogée · ${source.resultCount} résultat(s)`
                : source.status === "CONFIGURATION_REQUIRED"
                  ? "non configurée"
                  : "indisponible pendant cette recherche";
            return (
              <li key={source.sourceName}>
                {source.sourceName} : {state}
              </li>
            );
          })}
        </ul>
      )}
      {searched && !candidates.length && !error && <p className="text-sm text-ink-600">Aucune fiche trouvée pour ces critères.</p>}
      {!!candidates.length && (
        <>
          <ul className="space-y-3">
            {candidates.map((candidate) => (
              <ProspectDiscoveryResult
                key={candidate.id}
                candidate={candidate}
                imported={sourceSavedIds.has(candidate.id)}
                prospectAlreadyCreated={!!createdProspectIds[candidate.id]}
                pending={importingId === candidate.id || importingId !== null}
                onImport={(value) => void importCandidate(value)}
              />
            ))}
          </ul>
          {attribution && <p className="mt-4 text-xs text-ink-500">{attribution}</p>}
        </>
      )}
    </Card>
  );
};
