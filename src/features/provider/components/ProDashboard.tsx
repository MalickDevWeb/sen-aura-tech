/**
 * Espace Prestataire Pro : une seule page, données réelles via useProDashboard (API /api/pro/*).
 * Le menu est rendu par le DashboardLayout partagé (config/menus.ts).
 */
import React, { useEffect, useMemo, useState } from "react";
import { getSession } from "@/shared/shell";
import { Sparkles } from "lucide-react";
import { Button, Card, Notice } from "@/shared/ui";
import { useProDashboard } from "../hooks/useProDashboard";
import { ProHeaderBanner } from "./tabs/ProHeaderBanner";
import { ProAvailableMissionsTab } from "./tabs/ProAvailableMissionsTab";
import { ProActiveMissionsTab } from "./tabs/ProActiveMissionsTab";
import { ProPayoutsTab } from "./tabs/ProPayoutsTab";
import { ProBookingsTab } from "./tabs/ProBookingsTab";
import { ProPortfolioManager } from "./ProPortfolioManager";
import { ProPortfolioUploadForm } from "./ProPortfolioUploadForm";
import { ProOverviewTab } from "./tabs/ProOverviewTab";
import { ProProfileEditor } from "./ProProfileEditor";
import { formatDate } from "@/shared/utils/format";

interface ProDashboardProps {
  proTab: string;
  setProTab: (tab: string) => void;
  currency: "FCFA" | "EUR";
  onNavigate: (view: string) => void;
  setConfirmConfig: (config: any) => void;
  /** @deprecated Ignoré : les réservations adressées à ce prestataire sont chargées par useProDashboard (GET /api/pro/bookings). */
  bookings?: any[];
  /** Identifiants des interventions en cours — remontés à DashboardPage pour le badge du menu */
  acceptedMissions?: string[];
  setAcceptedMissions?: (ids: string[]) => void;
  /** Nombre de missions disponibles — remonté pour le badge « Demandes disponibles » */
  onAvailableCountChange?: (count: number) => void;
}

export const ProDashboard: React.FC<ProDashboardProps> = ({
  proTab,
  setProTab,
  setAcceptedMissions,
  onAvailableCountChange,
}) => {
  const pro = useProDashboard();
  const availableCount = pro.availableMissions.length;
  useEffect(() => {
    onAvailableCountChange?.(availableCount);
  }, [availableCount, onAvailableCountChange]);
  const user = getSession().user;
  const [portfolioView, setPortfolioView] = useState<{ mode: "list" | "form"; item?: any; notice?: string }>({
    mode: "list",
  });

  // Badge « Interventions en cours » du menu = missions réellement actives.
  const activeIds = pro.activeMissions.map((m) => m.id).join("|");
  useEffect(() => {
    setAcceptedMissions?.(activeIds ? activeIds.split("|") : []);
  }, [activeIds, setAcceptedMissions]);

  // Retour d'action effacé au changement d'onglet.
  const { setFeedback } = pro;
  useEffect(() => setFeedback(null), [proTab, setFeedback]);

  const recentMissions = useMemo(
    () => [...pro.availableMissions, ...pro.activeMissions, ...pro.completedMissions],
    [pro.availableMissions, pro.activeMissions, pro.completedMissions],
  );
  const subscription = user.profiles?.PROFESSIONAL?.subscription;
  const onTrial = subscription?.status === "TRIAL" || user.proStatus === "ESSAI_GRATUIT";
  const trialEnd = subscription?.trialEndsAt || user.trialExpiresAt;

  return (
    <div className="w-full min-w-0 space-y-5">
      {onTrial && proTab === "overview" && (
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold text-navy-900">
                Essai gratuit en cours{trialEnd ? ` jusqu'au ${formatDate(trialEnd)}` : ""}
              </p>
              <p className="text-[13px] text-ink-600">
                Choisissez une formule avant la fin de l'essai pour rester visible des clients.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setProTab("subscription")}>
            Mon abonnement
          </Button>
        </Card>
      )}

      {pro.loadError && <Notice tone="error">{pro.loadError}</Notice>}
      {pro.feedback && proTab !== "overview" && (
        <Notice
          tone={pro.feedback.tone}
          action={
            pro.feedback.subscription ? (
              <Button size="sm" variant="secondary" onClick={() => setProTab("subscription")}>
                Mon abonnement
              </Button>
            ) : undefined
          }
        >
          {pro.feedback.text}
        </Notice>
      )}

      {proTab === "overview" && (
        <ProOverviewTab
          missions={recentMissions}
          availableCount={pro.availableMissions.length}
          activeCount={pro.activeMissions.length}
          walletBalanceFCFA={pro.earnings.availableBalanceFCFA}
          setProTab={setProTab}
        />
      )}

      {(proTab === "missions" || proTab === "active") && (
        <ProHeaderBanner
          isOnline={pro.isOnline}
          certified={!!user.proApproved}
          busy={pro.actionLoading === "online"}
          onToggle={pro.handleToggleOnline}
        />
      )}

      {proTab === "missions" && (
        <ProAvailableMissionsTab
          availableMissions={pro.availableMissions}
          loading={pro.loading}
          actionLoading={pro.actionLoading}
          onAccept={pro.handleAcceptMission}
          onRefresh={pro.reload}
        />
      )}

      {proTab === "bookings" && (
        <ProBookingsTab
          bookings={pro.bookings}
          loading={pro.loading}
          actionLoading={pro.actionLoading}
          onSetStatus={pro.handleBookingStatus}
          onRefresh={pro.reload}
        />
      )}

      {proTab === "active" && (
        <ProActiveMissionsTab
          activeMissions={pro.activeMissions}
          loading={pro.loading}
          actionLoading={pro.actionLoading}
          onGoAvailable={() => setProTab("missions")}
          onUpdateStep={pro.handleUpdateStepStatus}
          onFinalize={pro.handleFinalizeMission}
        />
      )}

      {proTab === "portfolio" &&
        (portfolioView.mode === "list" ? (
          <ProPortfolioManager
            proId={user.id}
            notice={portfolioView.notice}
            onCreate={() => setPortfolioView({ mode: "form" })}
            onEdit={(item) => setPortfolioView({ mode: "form", item })}
          />
        ) : (
          <ProPortfolioUploadForm
            editItem={portfolioView.item}
            onCancel={() => setPortfolioView({ mode: "list" })}
            onServiceCreated={(s) =>
              setPortfolioView({ mode: "list", notice: `Réalisation « ${s?.title ?? ""} » publiée sur votre profil.` })
            }
            onServiceUpdated={() => setPortfolioView({ mode: "list", notice: "Réalisation mise à jour." })}
          />
        ))}

      {proTab === "payouts" && (
        <ProPayoutsTab
          earnings={pro.earnings}
          payouts={pro.payouts}
          loading={pro.loading}
          onRequestPayout={pro.requestPayout}
        />
      )}

      {proTab === "profile" && (
        <ProProfileEditor
          completedMissions={pro.completedMissions}
          activeCount={pro.activeMissions.length}
          totalEarnedFCFA={pro.earnings.totalEarnedFCFA}
          onSaved={() => void pro.reload()}
        />
      )}
    </div>
  );
};
