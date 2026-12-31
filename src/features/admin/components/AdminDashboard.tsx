import React, { useEffect } from "react";
import { viewAsActions } from "@/shared/shell";
import {
  AdminOverviewTab,
  AdminQuotesTab,
  AdminUsersTab,
  AdminProsTab,
  AdminShopTab,
  AdminAmbassadorsTab,
  AdminAcademyTab,
  AdminLogsTab,
  AdminErrorsTab,
  AdminMissionsTab,
  AdminSupportTab,
  AdminSettingsTab,
  AdminSecurityTab,
  AdminSpacesTab,
  AdminPartnersTab,
  AdminRecruitmentTab,
  AdminIntelligenceTab,
  AdminPaymentsTab,
  AdminTeamTab,
  AdminVisualsTab,
  AdminDocumentsTab,
} from "./tabs";
import { type AdminDashboardProps } from "../types";
import { AdminControlCenterTab } from "./tabs/AdminControlCenterTab";
import { AdminReliabilityTab } from "@/features/reviews";
import { TeamMemberConsole } from "./TeamMemberConsole";
import { AdminTrashTab } from "./tabs/AdminTrashTab";

export type { AdminDashboardProps };

/**
 * Espace Super Admin : aiguillage vers l'onglet actif (menu : config/menus.ts). `teamMode` : la même console vue par
 * un membre de l'équipe, réduite à ses droits (TeamMemberConsole).
 */
export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  const { adminTab, setAdminTab } = props;

  // Retour d'une consultation « Voir comme » : même onglet, même position (y compris après un rechargement).
  useEffect(() => {
    const back = viewAsActions.takeAdminReturn();
    if (!back) return;
    if (back.tab && back.tab !== adminTab) setAdminTab(back.tab);
    const timer = setTimeout(() => window.scrollTo({ top: back.scrollY }), 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (props.teamMode)
    return (
      <TeamMemberConsole adminTab={adminTab} setAdminTab={setAdminTab}>
        <AdminTab {...props} />
      </TeamMemberConsole>
    );
  return <AdminTab {...props} />;
};

const AdminTab: React.FC<AdminDashboardProps> = (props) => {
  switch (props.adminTab) {
    case "team":
      return <AdminTeamTab />;
    case "quotes":
      return <AdminQuotesTab {...props} />;
    case "users":
      return <AdminUsersTab {...props} />;
    case "trash":
      return <AdminTrashTab />;
    case "pros":
      return <AdminProsTab {...props} />;
    case "shop":
    case "store":
      return <AdminShopTab {...props} />;
    case "ambassadors":
      return <AdminAmbassadorsTab {...props} />;
    case "partners":
      return <AdminPartnersTab {...props} />;
    case "recruitment":
      return <AdminRecruitmentTab {...props} />;
    case "intelligence":
      return <AdminIntelligenceTab />;
    case "payments":
      return <AdminPaymentsTab />;
    case "academy":
      return <AdminAcademyTab {...props} />;
    case "logs":
      return <AdminLogsTab {...props} />;
    case "errors":
      return <AdminErrorsTab />;
    case "missions":
      return <AdminMissionsTab {...props} />;
    case "support":
      return <AdminSupportTab {...props} />;
    case "reliability":
      return <AdminReliabilityTab />;
    case "control":
      return <AdminControlCenterTab {...props} />;
    case "visuals":
      return <AdminVisualsTab />;
    case "documents":
      return <AdminDocumentsTab />;
    case "settings":
      return <AdminSettingsTab {...(props as any)} />;
    case "security":
      return <AdminSecurityTab {...props} />;
    case "spaces":
      return <AdminSpacesTab {...props} />;
    default:
      return <AdminOverviewTab {...props} />;
  }
};
