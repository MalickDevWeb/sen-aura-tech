import React, { useCallback, useEffect, useRef, useState } from "react";
import { Building2, Eye, Plus } from "lucide-react";
import type { IntelligenceProspectDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Button, Card, CardHeader, DataTable, Notice, Pager } from "@/shared/ui";
import { ProspectDetailPanel } from "./AdminIntelligenceTab/ProspectDetailPanel";
import { ProspectCreateForm } from "./AdminIntelligenceTab/ProspectCreateForm";
import { ProspectDiscoveryPanel } from "./AdminIntelligenceTab/ProspectDiscoveryPanel";
import { ProspectFilters, type ProspectFiltersValue } from "./AdminIntelligenceTab/ProspectFilters";
import { ProspectPipelineStatistics } from "./AdminIntelligenceTab/ProspectPipelineStatistics";
import { ProspectToolbar } from "./AdminIntelligenceTab/ProspectToolbar";
import { buildProspectQuery } from "./AdminIntelligenceTab/prospect-query";
import { useProspectCsvExport } from "./AdminIntelligenceTab/useProspectCsvExport";
import { useProspectPipelineStatistics } from "./AdminIntelligenceTab/useProspectPipelineStatistics";
import { prospectColumns } from "./AdminIntelligenceTab/columns";

const PAGE_SIZE = 20;
const EMPTY_FILTERS: ProspectFiltersValue = { search: "", city: "", status: "", overdue: false };

export const AdminIntelligenceTab: React.FC = () => {
  const [prospects, setProspects] = useState<IntelligenceProspectDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [showCreate, setShowCreate] = useState(false);
  const [showDiscovery, setShowDiscovery] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<IntelligenceProspectDTO | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);
  const pipelineStatistics = useProspectPipelineStatistics(refreshKey);
  const csvExport = useProspectCsvExport(appliedFilters);

  const reload = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setListError(null);
    const query = buildProspectQuery(appliedFilters, page, PAGE_SIZE);
    const result = await intelligenceApi.list(query);
    if (currentRequest !== requestId.current) return;
    if (!result.ok || !result.data) {
      setListError(result.error ?? "La liste des prospects n'a pas pu être chargée.");
    } else {
      setProspects(result.data.prospects);
      setTotal(result.data.total);
    }
    setLoading(false);
  }, [appliedFilters, page]);

  useEffect(() => {
    void reload();
    return () => {
      requestId.current += 1;
    };
  }, [reload, refreshKey]);

  const applyFilters = () => {
    setPage(1);
    setAppliedFilters(filters);
  };
  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };
  const created = (name: string) => {
    setNotice(`Le prospect « ${name} » a été créé.`);
    setShowCreate(false);
    setPage(1);
    setRefreshKey((key) => key + 1);
  };
  const refreshData = () => {
    void reload();
    void pipelineStatistics.reload();
  };
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(
    appliedFilters.search.trim() || appliedFilters.city.trim() || appliedFilters.status || appliedFilters.overdue,
  );

  if (selectedProspect) {
    return (
      <ProspectDetailPanel
        prospect={selectedProspect}
        onClose={() => {
          setSelectedProspect(null);
          setRefreshKey((key) => key + 1);
        }}
      />
    );
  }

  return (
    <Card padding="lg">
      <CardHeader
        title={`Prospects commerciaux (${total})`}
        action={
          <ProspectToolbar
            loading={loading || pipelineStatistics.loading}
            exporting={csvExport.loading}
            canExport={!loading && total > 0}
            onDiscover={() => {
              setShowDiscovery((visible) => !visible);
              setNotice(null);
            }}
            onRefresh={refreshData}
            onCreate={() => {
              setShowCreate((visible) => !visible);
              setNotice(null);
            }}
            onExport={() => void csvExport.exportCsv()}
          />
        }
      />
      <p className="mb-5 text-[13px] text-ink-600">
        Suivez les contacts et leurs prochaines étapes. Les informations trouvées restent distinctes des faits vérifiés.
      </p>
      {notice && (
        <Notice tone="success" className="mb-4">
          {notice}
        </Notice>
      )}
      {listError && (
        <Notice tone="error" className="mb-4">
          Impossible de charger les prospects : {listError}
        </Notice>
      )}
      {pipelineStatistics.error && (
        <Notice tone="error" className="mb-4">
          Impossible de charger les indicateurs du pipeline : {pipelineStatistics.error}
        </Notice>
      )}
      {pipelineStatistics.overdueError && (
        <Notice tone="error" className="mb-4">
          Impossible de charger le nombre d'actions en retard : {pipelineStatistics.overdueError}
        </Notice>
      )}
      {csvExport.error && (
        <Notice tone="error" className="mb-4">
          {csvExport.error}
        </Notice>
      )}
      {csvExport.success && (
        <Notice tone="success" className="mb-4">
          {csvExport.success}
        </Notice>
      )}

      <ProspectPipelineStatistics
        loading={pipelineStatistics.loading}
        statistics={pipelineStatistics.statistics}
        overdueCount={pipelineStatistics.overdueCount}
      />

      {showDiscovery && (
        <ProspectDiscoveryPanel
          onImported={() => {
            setPage(1);
            setRefreshKey((key) => key + 1);
          }}
        />
      )}
      {showCreate && <ProspectCreateForm onCancel={() => setShowCreate(false)} onCreated={created} />}
      <ProspectFilters value={filters} onChange={setFilters} onApply={applyFilters} onClear={clearFilters} />
      <DataTable
        label="Prospects commerciaux"
        rows={prospects}
        rowKey={(prospect) => prospect.id}
        columns={prospectColumns}
        actions={[
          {
            label: "Ouvrir le dossier",
            icon: <Eye className="h-4 w-4" />,
            onClick: (prospect: IntelligenceProspectDTO) => setSelectedProspect(prospect),
          },
        ]}
        loading={loading}
        empty={{
          icon: <Building2 className="h-5 w-5" />,
          title: hasFilters ? "Aucun résultat" : "Aucun prospect",
          text: hasFilters
            ? "Aucun prospect ne correspond à ces filtres."
            : "Créez une fiche pour commencer le suivi commercial.",
          action: !hasFilters && (
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setShowCreate(true)}>
              Ajouter un prospect
            </Button>
          ),
        }}
      />
      {pageCount > 1 && (
        <Pager
          label="Prospects commerciaux"
          current={page - 1}
          size={PAGE_SIZE}
          total={total}
          pageCount={pageCount}
          setPage={(nextPage) => setPage(nextPage + 1)}
        />
      )}
      {loading && prospects.length > 0 && <p className="mt-2 text-right text-xs text-ink-500">Mise à jour…</p>}
    </Card>
  );
};
