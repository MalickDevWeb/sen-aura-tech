import React, { useMemo } from "react";
import { Briefcase, Star, Wallet, Wrench } from "lucide-react";
import { Card, CardHeader, Chart, PriceDisplay, type ChartPoint } from "@/shared/ui";
import type { Mission } from "../../hooks/useProDashboard";

/** Missions terminées par mois sur les 6 derniers mois (données réelles uniquement). */
function monthlyCompleted(missions: Mission[]): ChartPoint[] {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const counts = months.map(() => 0);
  missions.forEach((m) => {
    const d = new Date(m.completedAt || "");
    if (Number.isNaN(d.getTime())) return;
    const i = months.findIndex((x) => x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth());
    if (i >= 0) counts[i] += 1;
  });
  return months.map((d, i) => ({
    label: d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
    short: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
    value: counts[i],
  }));
}

interface ProStatsCardProps {
  completedMissions: Mission[];
  activeCount: number;
  totalEarnedFCFA: number;
  rating: number;
  reviews: number;
}

/** Statistiques réelles du prestataire (missions, gains, note) et missions terminées par mois. */
export const ProStatsCard: React.FC<ProStatsCardProps> = ({
  completedMissions,
  activeCount,
  totalEarnedFCFA,
  rating,
  reviews,
}) => {
  const months = useMemo(() => monthlyCompleted(completedMissions), [completedMissions]);
  const hasChart = months.some((m) => m.value > 0);
  return (
    <Card>
      <CardHeader title="Mes statistiques" />
      <dl className="grid grid-cols-2 gap-3">
        {[
          { icon: <Briefcase className="h-4 w-4" />, label: "Terminées", value: completedMissions.length },
          { icon: <Wrench className="h-4 w-4" />, label: "En cours", value: activeCount },
          {
            icon: <Wallet className="h-4 w-4" />,
            label: "Gains",
            value: <PriceDisplay amountFcfa={totalEarnedFCFA} />,
          },
          {
            icon: <Star className="h-4 w-4" />,
            label: "Note",
            value: reviews > 0 ? `${rating.toFixed(1)} / 5` : "—",
          },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-ink-50 p-3">
            <dt className="flex items-center gap-1.5 text-[12px] text-ink-600">
              <span className="text-gold-700">{s.icon}</span>
              {s.label}
            </dt>
            <dd className="mt-1 text-[17px] font-extrabold text-navy-900">{s.value}</dd>
          </div>
        ))}
      </dl>
      {hasChart && (
        <figure className="mt-4">
          <figcaption className="text-[12.5px] font-semibold text-ink-600">
            Missions terminées — 6 derniers mois
          </figcaption>
          <div className="mt-2">
            <Chart
              variant="bar"
              height={128}
              yAxis={false}
              points={months}
              periodHeader="Mois"
              label="Missions terminées par mois"
              formatValue={(n) => `${n} mission${n > 1 ? "s" : ""} terminée${n > 1 ? "s" : ""}`}
            />
          </div>
        </figure>
      )}
    </Card>
  );
};
