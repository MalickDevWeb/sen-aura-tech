import React from "react";
import type { UserRole } from "@/services/api/contracts";
import { isRoleAvailable, useSystemConfig } from "@/config/system-config";
import { ReceivedReviewsPanel } from "@/features/reviews";
import { ProDashboard } from "@/features/provider";
import { FormateurDashboard } from "@/features/trainer";
import { VendeurDashboard } from "@/features/seller";
import { ProfileSubscriptionCard } from "@/shared/components/workspace/ProfileSubscriptionCard";
import { SUBSCRIPTION_TAB } from "../../config/menus";
import type { DashboardPageState } from "./useDashboardPageState";
import type { DashboardData, DashboardTabs } from "./types";

interface ProRoleDashboardsProps {
  role: UserRole;
  activeTab: string;
  isRoleActive: (r: string) => boolean;
  tabs: DashboardTabs;
  data: DashboardData;
  s: DashboardPageState;
  currency: "FCFA" | "EUR";
  onNavigate?: (tab: string) => void;
}

/** Espaces Prestataire, Formateur et Vendeur (avec les avis clients reçus). */
export const ProRoleDashboards: React.FC<ProRoleDashboardsProps> = ({
  role,
  activeTab,
  isRoleActive,
  tabs,
  data,
  s,
  currency,
  onNavigate,
}) => {
  const config = useSystemConfig();
  const roleOpen = isRoleAvailable(config, role);
  const { setConfirmConfig, acceptedMissions, setAcceptedMissions, setAvailableMissionCount } = s;
  const { formateurBalance, setFormateurBalance, issuedCertificates, setIssuedCertificates } = s;
  const { setSelectedCoursePreview, setSelectedCertStudent, setSelectedVendorProductForMedia } = s;
  return (
    <>
      {/* Avis clients reçus (prestataire, vendeur, formateur) */}
      {(role === "PROFESSIONAL" || role === "VENDEUR" || role === "FORMATEUR") &&
        roleOpen &&
        isRoleActive(role) &&
        activeTab === "reviews" && <ReceivedReviewsPanel />}

      {/* « Mon abonnement » : formule, statut, échéance, renouvellement (prestataire, vendeur, formateur) */}
      {(role === "PROFESSIONAL" || role === "VENDEUR" || role === "FORMATEUR") &&
        roleOpen &&
        isRoleActive(role) &&
        activeTab === SUBSCRIPTION_TAB && <ProfileSubscriptionCard profileType={role} showHistory />}

      {role === "PROFESSIONAL" && roleOpen && isRoleActive("PROFESSIONAL") && (
        <ProDashboard
          proTab={tabs.proTab}
          setProTab={tabs.setProTab}
          currency={currency}
          onNavigate={onNavigate}
          setConfirmConfig={setConfirmConfig}
          acceptedMissions={acceptedMissions}
          setAcceptedMissions={setAcceptedMissions}
          onAvailableCountChange={setAvailableMissionCount}
        />
      )}

      {role === "FORMATEUR" && roleOpen && isRoleActive("FORMATEUR") && (
        <FormateurDashboard
          formateurTab={tabs.formateurTab}
          setFormateurTab={tabs.setFormateurTab}
          currency={currency}
          onNavigate={onNavigate}
          setConfirmConfig={setConfirmConfig}
          formateurCourses={data.formateurCourses}
          setFormateurCourses={data.setFormateurCourses}
          formateurStudents={data.formateurStudents}
          setFormateurStudents={data.setFormateurStudents}
          formateurBalance={formateurBalance}
          setFormateurBalance={setFormateurBalance}
          issuedCertificates={issuedCertificates}
          setIssuedCertificates={setIssuedCertificates}
          setSelectedCoursePreview={setSelectedCoursePreview}
          setSelectedCertStudent={setSelectedCertStudent}
        />
      )}

      {role === "VENDEUR" && roleOpen && isRoleActive("VENDEUR") && (
        <VendeurDashboard
          vendeurTab={tabs.vendeurTab}
          setVendeurTab={tabs.setVendeurTab}
          currency={currency}
          onNavigate={onNavigate}
          setConfirmConfig={setConfirmConfig}
          setSelectedVendorProductForMedia={setSelectedVendorProductForMedia}
        />
      )}
    </>
  );
};
