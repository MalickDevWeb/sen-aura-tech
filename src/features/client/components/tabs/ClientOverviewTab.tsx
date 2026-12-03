import React, { useMemo } from "react";
import {
  FileText,
  ShoppingBag,
  Calendar,
  GraduationCap,
  MessageSquare,
  Headphones,
  Sparkles,
  ArrowRight,
  Plus,
  Users,
} from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { store } from "@/shared/state/store";
import { ConfirmConfig } from "@/shared/components/ActionConfirmModal";
import { Button, Card, CardHeader, StatCard, ActivityList, EmptyState, type ActivityItem } from "@/shared/ui";
import { SeeAllLink } from "@/shared/components/workspace";
import { BusinessStatus, OverviewGreeting, firstName } from "@/shared/components/workspace/overviewHelpers";
import { formatDate, timeAgo } from "@/shared/utils/format";

interface ClientOverviewTabProps {
  myQuotes: any[];
  myOrders: any[];
  myBookings: any[];
  /** Formations suivies et tickets du compte (API espace client). */
  coursesCount: number;
  ticketsCount: number;
  currency: "FCFA" | "EUR";
  setClientTab: (tab: string) => void;
  onOpenQuoteModal?: () => void;
  setConfirmConfig: (config: ConfirmConfig) => void;
  handleSwitchToAmbassador: () => void;
  onOpenActivationModal?: () => void;
}

const ts = (v?: string) => {
  const t = v ? new Date(v).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
};

export const ClientOverviewTab: React.FC<ClientOverviewTabProps> = ({
  myQuotes,
  myOrders,
  myBookings,
  coursesCount,
  ticketsCount,
  currency,
  setClientTab,
  onOpenQuoteModal,
  handleSwitchToAmbassador,
  onOpenActivationModal,
}) => {
  const user = store.currentUser;

  // Dernières activités réelles : devis, commandes et réservations, du plus récent au plus ancien.
  const activities = useMemo<ActivityItem[]>(() => {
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

  return (
    <div className="space-y-6">
      <OverviewGreeting
        name={firstName(user.fullName)}
        action={
          onOpenQuoteModal && (
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={onOpenQuoteModal}>
              Demander un devis
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<FileText className="h-5 w-5" />}
          value={myQuotes.length}
          label="Devis"
          tone="navy"
          onClick={() => setClientTab("quotes")}
        />
        <StatCard
          icon={<ShoppingBag className="h-5 w-5" />}
          value={myOrders.length}
          label="Commandes"
          tone="gold"
          onClick={() => setClientTab("orders")}
        />
        <StatCard
          icon={<GraduationCap className="h-5 w-5" />}
          value={coursesCount}
          label="Formations"
          tone="success"
          onClick={() => setClientTab("courses")}
        />
        <StatCard
          icon={<MessageSquare className="h-5 w-5" />}
          value={ticketsCount}
          label="Messages"
          tone="info"
          onClick={() => setClientTab("messages")}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Mes dernières activités"
            action={activities.length > 0 && <SeeAllLink onClick={() => setClientTab("quotes")} />}
          />
          <ActivityList
            items={activities}
            empty={
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Aucune activité pour le moment"
                text="Vos demandes de devis, commandes et réservations apparaîtront ici."
                action={
                  onOpenQuoteModal && (
                    <Button size="sm" onClick={onOpenQuoteModal}>
                      Demander un devis gratuit
                    </Button>
                  )
                }
              />
            }
          />
        </Card>

        <div className="min-w-0 space-y-5">
          <Card>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <Headphones className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-[16px] font-bold text-navy-900">Besoin d'aide ?</h3>
            <p className="mt-1 text-[13.5px] text-ink-600">
              Notre équipe vous répond rapidement pour vos devis, commandes et interventions.
            </p>
            <Button
              className="mt-4"
              size="sm"
              fullWidth
              iconRight={<ArrowRight className="h-4 w-4" />}
              onClick={() => setClientTab("messages")}
            >
              Contacter le support
            </Button>
          </Card>

          <div className="rounded-2xl bg-navy-900 p-5 shadow-card">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
              <Sparkles className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-[16px] font-bold text-on-strong">Passez au Profil Pro</h3>
            <p className="mt-1 text-[13.5px] text-navy-100">
              Prestataire, vendeur ou formateur : proposez vos services sur SEN AURA TECH avec le même compte.
            </p>
            <Button
              className="mt-4"
              variant="secondary"
              size="sm"
              fullWidth
              iconRight={<ArrowRight className="h-4 w-4" />}
              onClick={onOpenActivationModal}
              disabled={!onOpenActivationModal}
            >
              Activer
            </Button>
            <button
              type="button"
              onClick={handleSwitchToAmbassador}
              className="mt-3 flex w-full items-center justify-center gap-2 text-[13px] font-semibold text-gold-400 hover:text-gold-300"
            >
              <Users className="h-4 w-4" />
              Devenir ambassadeur
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
