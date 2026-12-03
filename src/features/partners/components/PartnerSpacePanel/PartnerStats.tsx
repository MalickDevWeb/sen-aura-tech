import React from "react";
import { Banknote, Briefcase, Clock, Wallet } from "lucide-react";
import type { PartnerStatsDTO } from "@/services/api/contract/domains/quotes";
import { PriceDisplay, StatCard } from "@/shared/ui";

/** Indicateurs du partenaire : projets, commissions acquises, à venir, disponible. */
export const PartnerStats: React.FC<{ stats: PartnerStatsDTO }> = ({ stats }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <StatCard
      icon={<Briefcase className="h-5 w-5" />}
      value={stats.projectsCount}
      label="Projets apportés"
      tone="navy"
    />
    <StatCard
      icon={<Banknote className="h-5 w-5" />}
      value={<PriceDisplay amountFcfa={stats.earnedCommissionFCFA} variant="amount" />}
      label="Commissions acquises"
      tone="success"
    />
    <StatCard
      icon={<Clock className="h-5 w-5" />}
      value={<PriceDisplay amountFcfa={stats.pendingCommissionFCFA + stats.forecastCommissionFCFA} variant="amount" />}
      label="À venir (livrés + en cours)"
      tone="info"
    />
    <StatCard
      icon={<Wallet className="h-5 w-5" />}
      value={<PriceDisplay amountFcfa={stats.availableFCFA} variant="amount" />}
      label="Disponible au retrait"
      tone="gold"
    />
  </div>
);
