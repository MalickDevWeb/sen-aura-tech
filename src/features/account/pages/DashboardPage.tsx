import React, { useState } from "react";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { ambassadorPath } from "@/domains/ambassadeurs";
import { store } from "@/shared/state/store";
import { ConfirmConfig, ActionConfirmModal } from "@/shared/components/ActionConfirmModal";
import { CustomDialog } from "@/shared/components/CustomDialog";
import { OfficialCertificateModal } from "@/features/documents";
import { QuoteRequestDTO } from "@/services/api/contracts";
import { AmbassadorDashboardPage } from "@/features/ambassadors";
import { VendorProductMediaModal } from "@/features/seller";
import { ClientDashboard } from "@/features/client";
import { ProDashboard } from "@/features/provider";
import { FormateurDashboard } from "@/features/trainer";
import { VendeurDashboard } from "@/features/seller";
import { AdminDashboard } from "@/features/admin";
import { ProStatusBanner } from "../components/ProStatusBanner";
import { ProfileSwitcher } from "../components/ProfileSwitcher";
import { ActivateProfileModal } from "../components/ActivateProfileModal";
import { CurrencyToggle, AiAssistantButton } from "../components/DashboardTopbarActions";
import { DashboardLayout } from "@/shared/layouts/dashboard/DashboardLayout";
import { usePrivateShell } from "@/shared/layouts/dashboard/PrivateShellContext";
import { PARTNER_MENU, PARTNER_SHORTCUT, ROLE_MENUS, withBadges } from "../config/menus";
import { CURRENCY_SWITCH_ENABLED } from "@/shared/state/SiteNavContext";
import { setPartnerSpace, usePartnerSpace } from "@/shared/state/partner-space";
import { UserSecurityTab } from "@/features/auth";
import { ReceivedReviewsPanel } from "@/features/reviews";
import { useClientDashboard } from "@/features/client";
import { useMyEnrollments } from "@/features/academy";
import { UserRole } from "@/services/api/contracts";
import { CoursePreviewModal } from "@/features/trainer";
import { DisconnectedState } from "../components/DisconnectedState";

import { useDashboardAuth } from "../hooks/useDashboardAuth";
import { useDashboardProAccess } from "../hooks/useDashboardProAccess";
import { useDashboardTabs } from "../hooks/useDashboardTabs";
import { usePartnerAccess } from "../hooks/usePartnerAccess";
import { PartnerSpacePanel, type PartnerSection } from "@/features/partners";
import { useDashboardData } from "../hooks/useDashboardData";
import { ROLE_DESCRIPTIONS } from "../constants/dashboard.constants";

interface DashboardPageProps {
  currency: "FCFA" | "EUR";
  onNavigate?: (tab: string) => void;
  onOpenQuoteModal?: () => void;
  onOpenAuthModal?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  currency,
  onNavigate,
  onOpenQuoteModal,
  onOpenAuthModal,
}) => {
  const {
    role,
    isLoggedIn,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    isActivationModalOpen,
    setIsActivationModalOpen,
    activationInitialProfile,
    handleOpenActivationModal,
  } = useDashboardAuth();
  const shell = usePrivateShell();
  const { proBannerState, isRoleActive, setProRoleActivations } = useDashboardProAccess(role);
  const tabs = useDashboardTabs(role);
  const isPartner = usePartnerAccess(store.currentUser.id, isLoggedIn);
  // Espace Partenaire : choisi dans le sélecteur d'espace (compte Client relié à une fiche partenaire)
  const partnerSpaceOn = usePartnerSpace();
  const inPartnerSpace = role === "CLIENT" && isPartner && partnerSpaceOn;
  const [partnerTab, setPartnerTab] = useState<PartnerSection | "security">("overview");
  const data = useDashboardData(role);
  const client = useClientDashboard();
  const myEnrollments = useMyEnrollments();

  // Local state for actions/modals
  const [acceptedMissions, setAcceptedMissions] = useState<string[]>([]);
  const [availableMissionCount, setAvailableMissionCount] = useState(0);
  const [issuedCertificates, setIssuedCertificates] = useState<string[]>([]);
  const [selectedCoursePreview, setSelectedCoursePreview] = useState<any | null>(null);
  const [formateurBalance, setFormateurBalance] = useState(0);
  const [selectedCertStudent, setSelectedCertStudent] = useState<any | null>(null);
  const [selectedVendorProductForMedia, setSelectedVendorProductForMedia] = useState<any | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig | null>(null);

  // Admin specifics
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("TOUS");
  const [adminQuotes, setAdminQuotes] = useState<QuoteRequestDTO[]>(store.quotes);
  const [adminQuoteFilter, setAdminQuoteFilter] = useState<string>("ALL");
  const [selectedQuoteForProposal, setSelectedQuoteForProposal] = useState<QuoteRequestDTO | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [proSearch, setProSearch] = useState("");

  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: string;
    placeholder?: string;
    defaultValue?: string;
    resolve: (v: string | undefined) => void;
  } | null>(null);

  const askPrompt = (
    title: string,
    message: string,
    placeholder?: string,
    defaultValue?: string,
  ): Promise<string | undefined> => {
    return new Promise((resolve) =>
      setPromptConfig({ title, message, placeholder, defaultValue: defaultValue || "", resolve }),
    );
  };

  if (!isLoggedIn) {
    return <DisconnectedState onOpenAuthModal={onOpenAuthModal} onNavigate={onNavigate} />;
  }

  const goToPublic = shell?.onNavigateToPublic ?? (() => onNavigate?.("home"));

  // ---- Menu du rôle (config/menus.ts) + onglet actif ----
  const menu = inPartnerSpace ? PARTNER_MENU : (ROLE_MENUS[role] ?? ROLE_MENUS.CLIENT);
  const tabState: Record<UserRole, [string, (tab: string) => void]> = {
    CLIENT: [tabs.clientTab, tabs.setClientTab],
    PROFESSIONAL: [tabs.proTab, tabs.setProTab],
    FORMATEUR: [tabs.formateurTab, tabs.setFormateurTab],
    VENDEUR: [tabs.vendeurTab, tabs.setVendeurTab],
    ADMIN: [tabs.adminTab, tabs.setAdminTab],
    AMBASSADOR: [tabs.ambassadorTab, tabs.setAmbassadorTab],
  };
  const [activeTab, setActiveTab] = inPartnerSpace
    ? ([partnerTab, (t: string) => setPartnerTab(t as PartnerSection | "security")] as [string, (tab: string) => void])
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
  const menuItems = inPartnerSpace ? menu.items : withBadges(menu.items, badgesByRole[role] ?? {});
  // Compte partenaire dans l'espace Client : raccourci vers l'Espace Partenaire
  const secondaryItems =
    role === "CLIENT" && isPartner && !inPartnerSpace ? [PARTNER_SHORTCUT, ...(menu.secondary ?? [])] : menu.secondary;

  const handleLogout = () => {
    setPartnerSpace(false);
    store.logout();
    goToPublic();
  };

  const handleSelect = (id: string) => {
    switch (id) {
      case "action:activate_pro":
        handleOpenActivationModal();
        return;
      case "action:ambassador":
        // Pas encore ambassadeur : présentation du programme (candidature) au lieu d'un clic sans effet
        void store.switchRole("AMBASSADOR").then((ok) => {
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
      case "action:partner":
        setPartnerTab("overview");
        if (role === "CLIENT") setPartnerSpace(true);
        else void store.switchRole("CLIENT").then((ok) => ok && setPartnerSpace(true));
        return;
      case "action:leave_partner":
        setPartnerSpace(false);
        return;
      case "action:leave_ambassador":
        store.switchRole("CLIENT");
        onNavigate?.("home");
        return;
      default:
        setActiveTab(id);
    }
  };

  const currencyToggle =
    shell && CURRENCY_SWITCH_ENABLED ? (
      <CurrencyToggle currency={shell.currency} setCurrency={shell.setCurrency} />
    ) : null;

  return (
    <DashboardLayout
      user={{
        name: store.currentUser.fullName || "Utilisateur",
        avatarUrl: store.currentUser.avatar,
        roleLabel: menu.roleLabel,
      }}
      spaceLabel={menu.spaceLabel}
      menu={menuItems}
      secondaryMenu={secondaryItems}
      mobileTabs={menu.mobileTabs}
      activeId={activeTab}
      onSelect={handleSelect}
      onLogout={handleLogout}
      onNavigateToPublic={goToPublic}
      mobileOpen={mobileDrawerOpen}
      onMobileOpenChange={setMobileDrawerOpen}
      topbarActions={
        <>
          <div className="w-60">
            <ProfileSwitcher
              onOpenActivationModal={handleOpenActivationModal}
              compact
              align="right"
              partnerAvailable={isPartner}
              onOpenPartner={() => handleSelect("action:partner")}
            />
          </div>
          {currencyToggle}
          {shell && <AiAssistantButton onClick={shell.onOpenAiDrawer} />}
        </>
      }
      drawerExtra={
        <div className="space-y-3">
          <ProfileSwitcher
            onOpenActivationModal={handleOpenActivationModal}
            compact={false}
            partnerAvailable={isPartner}
            onOpenPartner={() => handleSelect("action:partner")}
          />
          {currencyToggle}
        </div>
      }
    >
      <ProStatusBanner
        role={role}
        proBannerState={proBannerState}
        roleTitle={ROLE_DESCRIPTIONS[role]?.title || role}
        setConfirmConfig={setConfirmConfig}
      />

      {inPartnerSpace &&
        (partnerTab === "security" ? (
          <UserSecurityTab user={{ fullName: store.currentUser.fullName, phone: store.currentUser.phone }} />
        ) : (
          <PartnerSpacePanel section={partnerTab} onNavigate={setPartnerTab} />
        ))}

      {role === "CLIENT" && !inPartnerSpace && (
        <ClientDashboard
          clientTab={tabs.clientTab}
          setClientTab={tabs.setClientTab}
          currency={currency}
          onNavigate={onNavigate}
          onOpenQuoteModal={onOpenQuoteModal}
          setConfirmConfig={setConfirmConfig}
          setAdminQuotes={setAdminQuotes}
          onOpenActivationModal={() => handleOpenActivationModal()}
        />
      )}

      {/* Avis clients reçus (prestataire, vendeur, formateur) */}
      {(role === "PROFESSIONAL" || role === "VENDEUR" || role === "FORMATEUR") &&
        isRoleActive(role) &&
        activeTab === "reviews" && <ReceivedReviewsPanel />}

      {role === "PROFESSIONAL" && isRoleActive("PROFESSIONAL") && (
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

      {role === "FORMATEUR" && isRoleActive("FORMATEUR") && (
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

      {role === "VENDEUR" && isRoleActive("VENDEUR") && (
        <VendeurDashboard
          vendeurTab={tabs.vendeurTab}
          setVendeurTab={tabs.setVendeurTab}
          currency={currency}
          onNavigate={onNavigate}
          setConfirmConfig={setConfirmConfig}
          setSelectedVendorProductForMedia={setSelectedVendorProductForMedia}
        />
      )}

      {role === "ADMIN" && (
        <AdminDashboard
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
      )}

      {role === "AMBASSADOR" && (
        <AmbassadorDashboardPage
          currency={currency}
          activeTab={tabs.ambassadorTab as any}
          setActiveTab={tabs.setAmbassadorTab}
          onNavigateToPublic={() => onNavigate?.("ambassadeur")}
        />
      )}

      <ActionConfirmModal config={confirmConfig} onClose={() => setConfirmConfig(null)} />

      <CustomDialog
        isOpen={!!promptConfig}
        type="prompt"
        title={promptConfig?.title || ""}
        message={promptConfig?.message || ""}
        placeholder={promptConfig?.placeholder}
        defaultValue={promptConfig?.defaultValue}
        confirmLabel="Valider"
        cancelLabel="Annuler"
        onConfirm={(val) => {
          promptConfig?.resolve(val);
          setPromptConfig(null);
        }}
        onCancel={() => {
          promptConfig?.resolve(undefined);
          setPromptConfig(null);
        }}
      />

      <OfficialCertificateModal
        isOpen={!!selectedCertStudent}
        onClose={() => setSelectedCertStudent(null)}
        certificate={
          selectedCertStudent
            ? {
                // Aperçu : aucun certificat n'est délivré tant qu'il n'existe pas d'API de délivrance
                id: "APERÇU",
                preview: true,
                studentName: selectedCertStudent.name,
                courseTitle: selectedCertStudent.course,
                issueDate: selectedCertStudent.date || undefined,
                scoreOrMention: selectedCertStudent.mention || undefined,
                category: selectedCertStudent.category,
                instructorName: selectedCertStudent.instructor || selectedCertStudent.instructorName || undefined,
                hoursCount: Number(selectedCertStudent.hours) || 0,
              }
            : null
        }
      />

      <CoursePreviewModal
        course={selectedCoursePreview}
        onClose={() => setSelectedCoursePreview(null)}
        currency={currency}
      />

      {selectedVendorProductForMedia && (
        <VendorProductMediaModal
          product={selectedVendorProductForMedia}
          onClose={() => setSelectedVendorProductForMedia(null)}
          currency={currency}
        />
      )}

      {isActivationModalOpen && (
        <ActivateProfileModal
          isOpen
          onClose={() => setIsActivationModalOpen(false)}
          initialProfile={activationInitialProfile}
        />
      )}
    </DashboardLayout>
  );
};
