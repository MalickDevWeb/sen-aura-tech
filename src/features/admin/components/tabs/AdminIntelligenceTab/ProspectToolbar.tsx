import React from "react";
import { Download, Plus, RefreshCw, Search } from "lucide-react";
import { Button } from "@/shared/ui";

interface ProspectToolbarProps {
  loading: boolean;
  exporting: boolean;
  canExport: boolean;
  onDiscover: () => void;
  onRefresh: () => void;
  onCreate: () => void;
  onExport: () => void;
}

export const ProspectToolbar: React.FC<ProspectToolbarProps> = ({
  loading,
  exporting,
  canExport,
  onDiscover,
  onRefresh,
  onCreate,
  onExport,
}) => (
  <div className="flex flex-wrap gap-2">
    <Button size="sm" variant="outline" icon={<Search className="h-4 w-4" />} onClick={onDiscover}>
      Rechercher des entreprises
    </Button>
    <Button
      size="sm"
      variant="outline"
      icon={<Download className="h-4 w-4" />}
      loading={exporting}
      disabled={!canExport}
      onClick={onExport}
    >
      Exporter en CSV
    </Button>
    <Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={loading} onClick={onRefresh}>
      Actualiser
    </Button>
    <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={onCreate}>
      Nouveau prospect
    </Button>
  </div>
);
