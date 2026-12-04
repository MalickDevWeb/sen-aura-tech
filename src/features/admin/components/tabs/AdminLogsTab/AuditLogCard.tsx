/** Journaux (admin) : journal d'audit du serveur (actions sensibles). */
import React from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { AUDIT_ACTION_LABELS } from "@/services/api/contract/domains/admin";
import { Button, Card, CardHeader, DataTable } from "@/shared/ui";
import type { useAuditLog } from "../../../hooks/useAdminData";
import { auditColumns } from "./columns";

export const AuditLogCard: React.FC<{ auditLog: ReturnType<typeof useAuditLog> }> = ({ auditLog }) => (
  <Card padding="lg">
    <CardHeader
      title={auditLog.error ? "Journal d'audit" : `Journal d'audit (${auditLog.entries.length})`}
      action={
        <Button
          size="sm"
          variant="ghost"
          icon={<RefreshCw className="h-4 w-4" />}
          loading={auditLog.loading}
          onClick={auditLog.reload}
        >
          Actualiser
        </Button>
      }
    />
    <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
      Actions sensibles enregistrées par le serveur : comptes, rôles, PIN, validations, pare-feu, consultations « Voir
      comme ».
    </p>
    {auditLog.error ? (
      <p
        role="alert"
        className="rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900"
      >
        Journal indisponible : {auditLog.error}
      </p>
    ) : (
      <DataTable
        label="Journal d'audit"
        rows={auditLog.entries}
        loading={auditLog.loading && !auditLog.entries.length}
        rowKey={(e) => e.id}
        columns={auditColumns}
        pageSize={10}
        searchText={(e) =>
          `${AUDIT_ACTION_LABELS[e.action] ?? e.action} ${e.actorName ?? ""} ${e.targetName ?? ""} ${e.details ?? ""} ${e.teamRole ?? ""}`
        }
        searchPlaceholder="Rechercher une action, un compte…"
        filters={[
          { id: "ALL", label: "Tout" },
          { id: "VIEW_AS", label: "Voir comme", match: (e) => e.action.startsWith("VIEW_AS") },
          { id: "TEAM", label: "Équipe", match: (e) => e.action.startsWith("TEAM_") || !!e.teamRole },
          {
            id: "USER",
            label: "Comptes",
            match: (e) => e.action.startsWith("USER") || e.action.startsWith("PROFILE"),
          },
          {
            id: "SECU",
            label: "Sécurité",
            match: (e) => e.action.startsWith("PIN") || e.action.startsWith("SECURITY") || e.action === "IP_UNBLOCKED",
          },
        ]}
        empty={{
          icon: <ShieldCheck className="h-5 w-5" />,
          title: "Journal vide",
          text: "Les actions d'administration apparaîtront ici.",
        }}
      />
    )}
  </Card>
);
