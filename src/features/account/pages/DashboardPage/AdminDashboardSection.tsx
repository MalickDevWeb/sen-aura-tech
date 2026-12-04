import React from "react";
import { AdminDashboard } from "@/features/admin";
import type { useDashboardProAccess } from "../../hooks/useDashboardProAccess";
import type { DashboardPageState } from "./useDashboardPageState";
import type { DashboardData, DashboardTabs } from "./types";

interface AdminDashboardSectionProps {
  tabs: DashboardTabs;
  data: DashboardData;
  s: DashboardPageState;
  currency: "FCFA" | "EUR";
  onNavigate?: (tab: string) => void;
  onOpenAuthModal?: () => void;
  isRoleActive: (r: string) => boolean;
  setProRoleActivations: ReturnType<typeof useDashboardProAccess>["setProRoleActivations"];
  /** Espace « Équipe » d'un membre : console réduite à ses droits */
  teamMode?: boolean;
}

/** Espace administrateur. */
export const AdminDashboardSection: React.FC<AdminDashboardSectionProps> = ({
  tabs,
  data,
  s,
  currency,
  onNavigate,
  onOpenAuthModal,
  isRoleActive,
  setProRoleActivations,
  teamMode = false,
}) => {
  const { productSearch, setProductSearch, askPrompt, setSelectedCertStudent, setConfirmConfig } = s;
  const { adminQuotes, setAdminQuotes, formateurBalance, setAdminQuoteFilter, adminQuoteFilter } = s;
  const { setSelectedQuoteForProposal, selectedQuoteForProposal, setUserSearch, userSearch } = s;
  const { setUserRoleFilter, userRoleFilter, setProSearch, proSearch } = s;
  return (
    <AdminDashboard
      teamMode={teamMode}
      productSearch={productSearch}
      setProductSearch={setProductSearch}
      askPrompt={askPrompt}
      adminProducts={data.adminProducts}
      setAdminProducts={data.setAdminProducts}
      setFormateurCourses={data.setFormateurCourses}
      setSelectedCertStudent={setSelectedCertStudent}
      adminOrders={data.adminOrders}
      setAdminOrders={data.setAdminOrders}
      onOpenAuthModal={onOpenAuthModal}
      adminTab={tabs.adminTab}
      setAdminTab={tabs.setAdminTab}
      onNavigate={onNavigate}
      currency={currency}
      setConfirmConfig={setConfirmConfig}
      adminUsers={data.adminUsers}
      setAdminUsers={data.setAdminUsers}
      adminPros={data.adminPros}
      setAdminPros={data.setAdminPros}
      adminQuotes={adminQuotes}
      setAdminQuotes={setAdminQuotes}
      isRoleActive={isRoleActive}
      formateurCourses={data.formateurCourses}
      formateurStudents={data.formateurStudents}
      formateurBalance={formateurBalance}
      vendeurOrders={data.vendeurOrders}
      setAdminQuoteFilter={setAdminQuoteFilter}
      adminQuoteFilter={adminQuoteFilter}
      setSelectedQuoteForProposal={setSelectedQuoteForProposal}
      selectedQuoteForProposal={selectedQuoteForProposal}
      setProRoleActivations={setProRoleActivations}
      setUserSearch={setUserSearch}
      userSearch={userSearch}
      setUserRoleFilter={setUserRoleFilter}
      userRoleFilter={userRoleFilter}
      setProSearch={setProSearch}
      proSearch={proSearch}
    />
  );
};
