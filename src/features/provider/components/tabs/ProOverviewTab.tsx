import React, { useMemo } from "react";
import { Briefcase, Wrench, Wallet, Headphones, ShieldCheck, ArrowRight, Inbox } from "lucide-react";
import { store } from "@/shared/state/store";
import { getActiveSystemConfig } from "@/config/system-config";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  StatCard,
  ActivityList,
  EmptyState,
  PriceDisplay,
  buttonClass,
  type ActivityItem,
} from "@/shared/ui";
import type { Mission } from "../../hooks/useProDashboard";
import { MissionStatusBadge } from "../MissionStatusBadge";
import { SeeAllLink } from "@/shared/components/workspace";
import { OverviewGreeting, firstName } from "@/shared/components/workspace/overviewHelpers";
import { timeAgo } from "@/shared/utils/format";

interface ProOverviewTabProps {
  /** Missions récentes : demandes disponibles + interventions de ce prestataire (API /api/pro/missions) */
  missions: Mission[];
  availableCount: number;
  activeCount: number;
  /** Solde disponible en FCFA (gains des missions terminées − retraits) */
  walletBalanceFCFA: number;
  setProTab: (tab: string) => void;
}

const ts = (v?: string) => {
  const t = v ? new Date(v).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
};

export const ProOverviewTab: React.FC<ProOverviewTabProps> = ({
  missions,
  availableCount,
  activeCount,
  walletBalanceFCFA,
  setProTab,
}) => {
  const user = store.currentUser;
  const certified = !!user.proApproved;
  const subscription = user.profiles?.PROFESSIONAL?.subscription;
  const supportLink = getWhatsAppLink(
    getActiveSystemConfig().contacts?.whatsapp || "",
    "Bonjour SEN AURA TECH, j'ai besoin d'aide sur mon espace Prestataire Pro.",
  );

  const activities = useMemo<ActivityItem[]>(
    () =>
      [...missions]
        .sort((a, b) => ts(b.acceptedAt || b.createdAt) - ts(a.acceptedAt || a.createdAt))
        .slice(0, 5)
        .map((m) => ({
          id: String(m.id),
          icon: <Wrench className="h-5 w-5" />,
          title: [m.title, m.location].filter(Boolean).join(" – "),
          subtitle: [m.clientName ? `Client : ${m.clientName}` : "", timeAgo(m.acceptedAt || m.createdAt)]
            .filter(Boolean)
            .join(" · "),
          meta: <MissionStatusBadge status={m.status} />,
          onClick: () => setProTab(m.status === "DISPONIBLE" ? "missions" : "active"),
        })),
    [missions, setProTab],
  );

  return (
    <div className="space-y-6">
      <OverviewGreeting
        name={firstName(user.fullName)}
        action={
          certified ? (
            <Badge tone="success">Prestataire certifié</Badge>
          ) : (
            <Badge tone="warning">En attente d'agrément</Badge>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          icon={<Briefcase className="h-5 w-5" />}
          value={availableCount}
          label="Demandes"
          tone="navy"
          onClick={() => setProTab("missions")}
        />
        <StatCard
          icon={<Wrench className="h-5 w-5" />}
          value={activeCount}
          label="En cours"
          tone="info"
          onClick={() => setProTab("active")}
        />
        <div className="col-span-2 sm:col-span-1">
          <StatCard
            icon={<Wallet className="h-5 w-5" />}
            value={<PriceDisplay amountFcfa={walletBalanceFCFA} />}
            label="Portefeuille"
            tone="gold"
            onClick={() => setProTab("payouts")}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Demandes récentes"
            action={activities.length > 0 && <SeeAllLink onClick={() => setProTab("missions")} />}
          />
          <ActivityList
            items={activities}
            empty={
              <EmptyState
                icon={<Inbox className="h-5 w-5" />}
                title="Aucune demande pour le moment"
                text="Les nouvelles demandes d'intervention publiées apparaîtront ici."
                action={
                  <Button size="sm" variant="outline" onClick={() => setProTab("portfolio")}>
                    Publier un service
                  </Button>
                }
              />
            }
          />
        </Card>

        <div className="min-w-0 space-y-5">
          <div className="rounded-2xl bg-navy-900 p-5 shadow-card">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-[16px] font-bold text-on-strong">
              {certified ? "Votre Profil Pro" : "Passez au Profil Pro certifié"}
            </h3>
            <p className="mt-1 text-[13.5px] text-navy-100">
              {certified
                ? "Gardez vos compétences, réalisations et zones d'intervention à jour pour recevoir plus de demandes."
                : "Complétez votre profil et vos zones d'intervention pour obtenir le badge certifié et être visible des clients."}
            </p>
            {subscription?.planName && (
              <p className="mt-2 text-[12.5px] font-semibold text-gold-400">
                Formule : {subscription.status === "TRIAL" ? "Essai gratuit" : subscription.planName}
              </p>
            )}
            <Button
              className="mt-4"
              variant="secondary"
              size="sm"
              fullWidth
              iconRight={<ArrowRight className="h-4 w-4" />}
              onClick={() => setProTab("profile")}
            >
              {certified ? "Gérer mon profil" : "Activer"}
            </Button>
          </div>

          <Card>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <Headphones className="h-5 w-5" />
            </span>
            <h3 className="mt-3 text-[16px] font-bold text-navy-900">Besoin d'aide ?</h3>
            <p className="mt-1 text-[13.5px] text-ink-600">
              Une question sur une mission ou un paiement ? Écrivez-nous sur WhatsApp.
            </p>
            <a
              href={supportLink}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("primary", "sm", "mt-4 w-full")}
            >
              Contacter le support
            </a>
          </Card>
        </div>
      </div>
    </div>
  );
};
