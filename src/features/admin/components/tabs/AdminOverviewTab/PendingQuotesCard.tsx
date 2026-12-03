/** Vue d'ensemble (admin) : les 5 devis les plus récents à traiter. */
import React from "react";
import { ArrowRight, FileText } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { ActivityList, Button, Card, CardHeader, EmptyState, type ActivityItem } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { timeAgo } from "@/shared/utils/format";
import { toTime, type AdminDashboardProps } from "../../../types";

interface PendingQuotesCardProps {
  pendingQuotes: AdminDashboardProps["adminQuotes"];
  currency: AdminDashboardProps["currency"];
  setAdminTab: AdminDashboardProps["setAdminTab"];
}

export const PendingQuotesCard: React.FC<PendingQuotesCardProps> = ({ pendingQuotes, currency, setAdminTab }) => {
  const quoteItems: ActivityItem[] = [...pendingQuotes]
    .sort((a, b) => toTime(b.createdAt) - toTime(a.createdAt))
    .slice(0, 5)
    .map((q) => ({
      id: q.id,
      icon: <FileText className="h-5 w-5" />,
      title: q.serviceTitle || `Devis ${q.id}`,
      subtitle: [
        q.userName,
        timeAgo(q.createdAt),
        q.budgetFCFA ? `Budget ${formatCurrency(q.budgetFCFA, currency)}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      meta: <BusinessStatus status={q.status} />,
      onClick: () => setAdminTab("quotes"),
    }));

  return (
    <Card>
      <CardHeader
        title={`Devis à traiter (${pendingQuotes.length})`}
        action={
          <Button
            size="sm"
            variant="ghost"
            iconRight={<ArrowRight className="h-4 w-4" />}
            onClick={() => setAdminTab("quotes")}
          >
            Voir tout
          </Button>
        }
      />
      <ActivityList
        items={quoteItems}
        empty={
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="Aucun devis en attente"
            text="Les nouvelles demandes des clients apparaîtront ici."
          />
        }
      />
    </Card>
  );
};
