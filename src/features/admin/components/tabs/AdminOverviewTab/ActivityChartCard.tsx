/** Vue d'ensemble (admin) : graphique de l'activité quotidienne (devis, commandes, comptes) sur une période. */
import React, { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Card, Chart, EmptyState, Select, dailySeries } from "@/shared/ui";
import { toTime, type AdminDashboardProps } from "../../../types";

const PERIODS = [
  { value: "7", label: "7 jours" },
  { value: "30", label: "30 jours" },
  { value: "90", label: "90 jours" },
];

type ActivityChartCardProps = Pick<AdminDashboardProps, "adminQuotes" | "adminUsers"> & {
  adminOrders: NonNullable<AdminDashboardProps["adminOrders"]>;
};

export const ActivityChartCard: React.FC<ActivityChartCardProps> = ({ adminQuotes, adminOrders, adminUsers }) => {
  const [period, setPeriod] = useState("30");

  // Activité réelle : création de devis, de commandes et de comptes (horodatages fournis par l'API).
  const sources = useMemo(
    () => ({
      quotes: adminQuotes.map((q) => toTime(q.createdAt)).filter(Boolean),
      orders: adminOrders.map((o) => toTime(o.createdAt)).filter(Boolean),
      users: adminUsers.map((u) => toTime(u.createdAt)).filter(Boolean),
    }),
    [adminQuotes, adminOrders, adminUsers],
  );
  const days = Number(period);
  const since = Date.now() - days * 86400000;
  const points = useMemo(
    () => dailySeries([...sources.quotes, ...sources.orders, ...sources.users], (t) => t, { days }),
    [sources, days],
  );
  const totalInPeriod = points.reduce((s, p) => s + p.value, 0);
  const hasTimestamps = sources.quotes.length + sources.orders.length + sources.users.length > 0;
  const countSince = (list: number[]) => list.filter((t) => t >= since).length;

  return (
    <Card padding="lg">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-[16px] font-bold text-navy-900">
            Activité sur {PERIODS.find((p) => p.value === period)?.label}
          </h3>
          <p className="mt-0.5 text-[13px] text-ink-600">Nouveaux devis, commandes et comptes créés, par jour.</p>
        </div>
        <Select
          aria-label="Période du graphique"
          options={PERIODS}
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="w-full sm:w-40"
        />
      </div>
      {hasTimestamps ? (
        <>
          <Chart
            points={points}
            periodHeader="Jour"
            formatValue={(n) => `${n} événement${n > 1 ? "s" : ""}`}
            label={`Activité quotidienne sur ${days} jours`}
          />
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 sm:grid-cols-4">
            {[
              { label: "Total sur la période", value: totalInPeriod },
              { label: "Devis", value: countSince(sources.quotes) },
              { label: "Commandes", value: countSince(sources.orders) },
              { label: "Comptes", value: countSince(sources.users) },
            ].map((s) => (
              <div key={s.label}>
                <dt className="text-[12px] text-ink-600">{s.label}</dt>
                <dd className="text-[18px] font-extrabold text-navy-900">{s.value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="Pas encore de données datées"
          text="Le graphique se remplira dès que des devis, commandes ou comptes horodatés seront enregistrés."
        />
      )}
    </Card>
  );
};
