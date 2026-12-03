import React from "react";
import { Wrench } from "lucide-react";
import { Button, EmptyState, DataTable } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import type { ProActiveMissionsTabProps } from "./types";
import { useMissionClosing } from "./useMissionClosing";
import { missionColumns } from "./missionColumns";
import { MissionRowActions } from "./MissionRowActions";
import { MissionCloseDialog } from "./MissionCloseDialog";

export const ProActiveMissionsTab: React.FC<ProActiveMissionsTabProps> = ({
  activeMissions,
  loading,
  actionLoading,
  onGoAvailable,
  onUpdateStep,
  onFinalize,
}) => {
  const closingState = useMissionClosing(onFinalize);

  return (
    <div className="space-y-5">
      <TabHeader
        title="Interventions en cours"
        count={activeMissions.length}
        subtitle="Mettez à jour l'avancement à chaque étape : le client est informé en temps réel."
      />

      <DataTable
        label="Mes interventions en cours"
        rows={activeMissions}
        rowKey={(m) => m.id}
        columns={missionColumns}
        loading={loading}
        actions={(m) => (
          <MissionRowActions
            mission={m}
            actionLoading={actionLoading}
            onUpdateStep={onUpdateStep}
            onClose={closingState.setClosing}
          />
        )}
        empty={
          <EmptyState
            icon={<Wrench className="h-5 w-5" />}
            title="Aucune intervention en cours"
            text="Acceptez une demande disponible pour la retrouver ici et suivre son avancement."
            action={
              <Button size="sm" onClick={onGoAvailable}>
                Voir les demandes disponibles
              </Button>
            }
          />
        }
      />

      <MissionCloseDialog state={closingState} actionLoading={actionLoading} />
    </div>
  );
};
