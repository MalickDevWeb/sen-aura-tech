/** Carte « Honoraires par formation ». */
import React from "react";
import { Wallet } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Card, CardHeader, EmptyState } from "@/shared/ui";
import type { TrainerEarningsDTO } from "@/services/api/endpoints/trainer";

export const CourseEarningsCard: React.FC<{ earnings: TrainerEarningsDTO | null; currency: "FCFA" | "EUR" }> = ({
  earnings,
  currency,
}) => (
  <Card className="min-w-0">
    <CardHeader title="Honoraires par formation" />
    {earnings && earnings.byCourse.length ? (
      <ul className="divide-y divide-ink-100">
        {earnings.byCourse.map((c) => (
          <li key={c.courseId} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
            <span className="min-w-0">
              <span className="block truncate font-semibold text-navy-900">{c.title}</span>
              <span className="text-[12.5px] text-ink-500">
                {c.paidEnrollments} inscription{c.paidEnrollments > 1 ? "s" : ""} payée
                {c.paidEnrollments > 1 ? "s" : ""}
              </span>
            </span>
            <span className="shrink-0 font-bold text-navy-900">{formatCurrency(c.earnedFCFA, currency)}</span>
          </li>
        ))}
      </ul>
    ) : (
      <EmptyState
        icon={<Wallet className="h-5 w-5" />}
        title="Aucun honoraire pour le moment"
        text="Vos honoraires apparaîtront ici dès les premières inscriptions payées."
      />
    )}
  </Card>
);
