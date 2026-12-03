import { useMemo } from "react";
import { FileText, ShoppingBag, Calendar } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import type { ActivityItem } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate, timeAgo } from "@/shared/utils/format";

const ts = (v?: string) => {
  const t = v ? new Date(v).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
};

/** Dernières activités réelles : devis, commandes et réservations, du plus récent au plus ancien. */
export const useClientActivities = (
  myQuotes: any[],
  myOrders: any[],
  myBookings: any[],
  currency: "FCFA" | "EUR",
  setClientTab: (tab: string) => void,
) =>
  useMemo<ActivityItem[]>(() => {
    const rows: (ActivityItem & { at: number })[] = [
      ...myQuotes.map((q) => ({
        id: `q-${q.id}`,
        at: ts(q.createdAt),
        icon: <FileText className="h-5 w-5" />,
        title: `Devis — ${q.serviceTitle || "Demande de devis"}`,
        subtitle: [
          timeAgo(q.createdAt),
          // Proposition chiffrée publiée : son montant ; sinon le budget indiqué par le client
          q.proposalAmountFCFA && q.status !== "REFUSE"
            ? `Montant ${formatCurrency(q.proposalAmountFCFA, currency)}`
            : q.budgetFCFA
              ? `Budget ${formatCurrency(q.budgetFCFA, currency)}`
              : "",
        ]
          .filter(Boolean)
          .join(" · "),
        meta: <BusinessStatus status={q.status} />,
        onClick: () => setClientTab("quotes"),
      })),
      ...myOrders.map((o) => ({
        id: `o-${o.id}`,
        at: ts(o.createdAt),
        icon: <ShoppingBag className="h-5 w-5" />,
        title: `Commande #${o.id}`,
        subtitle: [timeAgo(o.createdAt), o.totalFCFA ? formatCurrency(o.totalFCFA, currency) : ""]
          .filter(Boolean)
          .join(" · "),
        meta: <BusinessStatus status={o.paymentStatus} />,
        onClick: () => setClientTab("orders"),
      })),
      ...myBookings.map((b) => ({
        id: `b-${b.id}`,
        at: ts(b.createdAt),
        icon: <Calendar className="h-5 w-5" />,
        title: `Réservation — ${b.proCategory || b.description || "Technicien"}`,
        subtitle: [b.date ? `Prévue le ${formatDate(b.date)}${b.time ? ` à ${b.time}` : ""}` : "", b.region || ""]
          .filter(Boolean)
          .join(" · "),
        meta: <BusinessStatus status={b.status} />,
        onClick: () => setClientTab("bookings"),
      })),
    ];
    return rows
      .sort((a, b) => b.at - a.at)
      .slice(0, 5)
      .map(({ at: _at, ...item }) => item);
  }, [myQuotes, myOrders, myBookings, currency, setClientTab]);
