/** Journaux (admin) : état de l'API mesuré (disponibilité, temps de réponse, base de données). */
import React from "react";
import { Clock, Database, RefreshCw, Server } from "lucide-react";
import { Button, Card, CardHeader, StatCard } from "@/shared/ui";
import type { useApiHealth } from "../../../hooks/useAdminData";

type ApiHealth = ReturnType<typeof useApiHealth>;

export const HealthCard: React.FC<ApiHealth> = ({ health, check }) => {
  const stateLabel = health.state === "loading" ? "Vérification…" : health.state === "up" ? "En ligne" : "Hors ligne";

  return (
    <Card padding="lg">
      <CardHeader
        title="État de la plateforme"
        action={
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw className="h-4 w-4" />}
            loading={health.state === "loading"}
            onClick={check}
          >
            Vérifier
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<Server className="h-5 w-5" />}
          value={stateLabel}
          label="API"
          tone={health.state === "down" ? "gold" : "success"}
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          value={health.latencyMs !== undefined ? `${health.latencyMs} ms` : "—"}
          label="Temps de réponse"
          tone="info"
        />
        <StatCard
          icon={<Database className="h-5 w-5" />}
          value={
            health.state === "up"
              ? health.databaseConfigured
                ? "Configurée"
                : health.mode === "mock"
                  ? "Mode démo"
                  : "Absente"
              : "—"
          }
          label="Base de données"
          tone={health.state === "up" && !health.databaseConfigured && health.mode !== "mock" ? "gold" : "navy"}
        />
        <StatCard
          icon={<RefreshCw className="h-5 w-5" />}
          value={
            health.checkedAt
              ? new Date(health.checkedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
              : "—"
          }
          label="Dernière vérification"
        />
      </div>
    </Card>
  );
};
