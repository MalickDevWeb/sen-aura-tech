import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { sessionActions, setTeamSpace, type TeamRightsState } from "@/shared/shell";
import { ambassadorPath } from "@/domains/ambassadeurs";
import { setPartnerSpace } from "@/shared/state/partner-space";
import type { UserRole } from "@/services/api/contracts";
import type { PartnerSection } from "@/features/partners";
import type { useClientDashboard } from "@/features/client";
import type { useMyEnrollments } from "@/features/academy";
import { PARTNER_MENU, PARTNER_SHORTCUT, ROLE_MENUS, TEAM_SHORTCUT, teamMenu, withBadges } from "../../config/menus";
import type { DashboardPageState } from "./useDashboardPageState";
import type { DashboardData, DashboardTabs } from "./types";

type PartnerTab = PartnerSection | "security";

interface MenuInput {
  role: UserRole;
  inPartnerSpace: boolean;
  isPartner: boolean;
  /** Espace « Équipe » (console d'administration réduite aux droits délégués) : proposé, ouvert, droits lus */
  team: { inTeamSpace: boolean; teamAvailable: boolean; teamRights: TeamRightsState };
  partnerTab: PartnerTab;
  setPartnerTab: (t: PartnerTab) => void;
  tabs: DashboardTabs;
  client: ReturnType<typeof useClientDashboard>;
  myEnrollments: ReturnType<typeof useMyEnrollments>;
  data: DashboardData;
  s: DashboardPageState;
}

/** Menu du rôle (config/menus.ts), onglet actif et compteurs réels affichés en badge. */
export function buildDashboardMenu({
  role,
  inPartnerSpace,
  isPartner,
  team: { inTeamSpace, teamAvailable, teamRights },
  partnerTab,
  setPartnerTab,
  tabs,
  client,
  myEnrollments,
  data,
  s,
}: MenuInput) {
  const { availableMissionCount, acceptedMissions, adminQuotes } = s;
  const menu = inTeamSpace
    ? teamMenu(teamRights)
    : inPartnerSpace
      ? PARTNER_MENU
      : (ROLE_MENUS[role] ?? ROLE_MENUS.CLIENT);
  const tabState: Record<UserRole, [string, (tab: string) => void]> = {
    CLIENT: [tabs.clientTab, tabs.setClientTab],
    PROFESSIONAL: [tabs.proTab, tabs.setProTab],
    FORMATEUR: [tabs.formateurTab, tabs.setFormateurTab],
    VENDEUR: [tabs.vendeurTab, tabs.setVendeurTab],
    ADMIN: [tabs.adminTab, tabs.setAdminTab],
    AMBASSADOR: [tabs.ambassadorTab, tabs.setAmbassadorTab],
  };
  const [activeTab, setActiveTab] = inTeamSpace
    ? tabState.ADMIN
    : inPartnerSpace
      ? ([partnerTab, (t: string) => setPartnerTab(t as PartnerSection | "security")] as [
          string,
          (tab: string) => void,
        ])
      : (tabState[role] ?? tabState.CLIENT);

  // Compteurs réels affichés en badge dans le menu (aucun chiffre inventé)
  const badgesByRole: Record<UserRole, Record<string, number | undefined>> = {
    CLIENT: {
      quotes: client.myQuotes.length,
      orders: client.myOrders.length,
      bookings: client.myBookings.length,
      courses: myEnrollments.enrollments.length,
    },
    PROFESSIONAL: { missions: availableMissionCount, active: acceptedMissions.length },
    FORMATEUR: { courses: data.formateurCourses.length, students: data.formateurStudents.length },
    VENDEUR: { stock: data.vendeurProducts.length, orders: data.vendeurOrders.length },
    ADMIN: { quotes: adminQuotes.length },
    AMBASSADOR: {},
  };
  const menuItems = inPartnerSpace || inTeamSpace ? menu.items : withBadges(menu.items, badgesByRole[role] ?? {});
  // Raccourcis vers les espaces rattachés au compte : Partenaire (depuis l'espace Client) et Équipe
  const shortcuts = [
    ...(teamAvailable && !inTeamSpace ? [TEAM_SHORTCUT] : []),
    ...(role === "CLIENT" && isPartner && !inPartnerSpace && !inTeamSpace ? [PARTNER_SHORTCUT] : []),
  ];
  const secondaryItems = shortcuts.length ? [...shortcuts, ...(menu.secondary ?? [])] : menu.secondary;
  return { menu, activeTab, setActiveTab, menuItems, secondaryItems };
}

interface SelectInput {
  role: UserRole;
  handleOpenActivationModal: () => void;
  onNavigate?: (tab: string) => void;
  setPartnerTab: (t: PartnerTab) => void;
  setActiveTab: (tab: string) => void;
}

/** Sélection d'une entrée du menu : actions spéciales (« action:… ») ou changement d'onglet. */
export const createSelectHandler =
  ({ role, handleOpenActivationModal, onNavigate, setPartnerTab, setActiveTab }: SelectInput) =>
  (id: string) => {
    switch (id) {
      case "action:activate_pro":
        handleOpenActivationModal();
        return;
      case "action:ambassador":
        // Pas encore ambassadeur : présentation du programme (candidature) au lieu d'un clic sans effet
        void sessionActions.switchRole("AMBASSADOR").then((ok) => {
          if (!ok) onNavigate?.("ambassadeur");
        });
        return;
      case "action:ambassador_page":
        // Sa propre carte vérifiée (celle que voient ses clients en scannant son QR code)
        void ambassadorsApi.me().then((res) => {
          const code = res.ok ? res.data?.ambassador?.ambassadorCode : "";
          if (code) window.history.pushState({}, "", ambassadorPath(code));
          onNavigate?.("ambassadeur");
        });
        return;
      case "action:team":
        setPartnerSpace(false);
        setTeamSpace(true);
        return;
      case "action:leave_team":
        setTeamSpace(false);
        return;
      case "action:partner":
        setTeamSpace(false);
        setPartnerTab("overview");
        if (role === "CLIENT") setPartnerSpace(true);
        else void sessionActions.switchRole("CLIENT").then((ok) => ok && setPartnerSpace(true));
        return;
      case "action:leave_partner":
        setPartnerSpace(false);
        return;
      case "action:leave_ambassador":
        sessionActions.switchRole("CLIENT");
        onNavigate?.("home");
        return;
      default:
        setActiveTab(id);
    }
  };

/** Props du sélecteur d'espace (barre supérieure et tiroir mobile) : rôles, Partenaire, Équipe. */
export const spaceSwitcherProps = (
  select: (id: string) => void,
  onOpenActivationModal: () => void,
  partnerAvailable: boolean,
  teamAvailable: boolean,
) => ({
  onOpenActivationModal,
  partnerAvailable,
  onOpenPartner: () => select("action:partner"),
  teamAvailable,
  onOpenTeam: () => select("action:team"),
});
