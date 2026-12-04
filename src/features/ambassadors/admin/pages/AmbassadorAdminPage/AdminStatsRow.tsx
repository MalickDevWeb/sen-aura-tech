/** Programme Ambassadeurs (admin) : chiffres clés, chacun ouvrant l'onglet correspondant. */
import React from "react";
import { TrendingUp, UserCheck, UserPlus, Wallet } from "lucide-react";
import { StatCard, PriceDisplay } from "@/shared/ui";
import type { AmbassadorApplicationDTO, AmbassadorProspectDTO, AmbassadorPayoutDTO } from "@/services/api/contracts";
import type { AdminSubTab, useAmbassadorAdmin } from "../../hooks/useAmbassadorAdmin";
import { sumBy } from "../../../constants/program";

interface AdminStatsRowProps {
  stats: ReturnType<typeof useAmbassadorAdmin>["stats"];
  activeAmbassadors: AmbassadorApplicationDTO[];
  pendingApps: AmbassadorApplicationDTO[];
  prospects: AmbassadorProspectDTO[];
  pendingPayouts: AmbassadorPayoutDTO[];
  setAdminSubTab: (tab: AdminSubTab) => void;
  /** Onglets ouverts à la session : un chiffre qui mène à un onglet interdit n'est pas affiché. */
  allowed: AdminSubTab[];
}

export const AdminStatsRow: React.FC<AdminStatsRowProps> = ({
  stats,
  activeAmbassadors,
  pendingApps,
  prospects,
  pendingPayouts,
  setAdminSubTab,
  allowed,
}) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    {allowed.includes("ambassadors") && (
      <StatCard
        tone="navy"
        icon={<UserCheck className="h-5 w-5" />}
        value={stats?.totalAmbassadors ?? activeAmbassadors.length}
        label="Ambassadeurs actifs"
        onClick={() => setAdminSubTab("ambassadors")}
      />
    )}
    {allowed.includes("applications") && (
      <StatCard
        tone="gold"
        icon={<UserPlus className="h-5 w-5" />}
        value={stats?.pendingApplications ?? pendingApps.length}
        label="Candidatures en attente"
        onClick={() => setAdminSubTab("applications")}
      />
    )}
    {allowed.includes("prospects") && (
      <StatCard
        tone="info"
        icon={<TrendingUp className="h-5 w-5" />}
        value={
          <PriceDisplay
            variant="amount"
            amountFcfa={stats?.totalPipelineFCFA ?? sumBy(prospects, (p) => p.estimatedBudgetFCFA)}
          />
        }
        label={`Pipeline (${prospects.length} prospects)`}
        onClick={() => setAdminSubTab("prospects")}
      />
    )}
    {allowed.includes("payouts") && (
      <StatCard
        tone="success"
        icon={<Wallet className="h-5 w-5" />}
        value={
          <PriceDisplay
            variant="amount"
            amountFcfa={stats?.pendingPayoutsAmountFCFA ?? sumBy(pendingPayouts, (p) => p.amountFCFA)}
          />
        }
        label={`À verser (${pendingPayouts.length} retraits)`}
        onClick={() => setAdminSubTab("payouts")}
      />
    )}
  </div>
);
