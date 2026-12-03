import React, { useState } from "react";
import { Clock3, RefreshCw, ShieldAlert } from "lucide-react";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { useAmbassador } from "../hooks/useAmbassador";
import { AmbassadorOverviewTab } from "../components/tabs/AmbassadorOverviewTab";
import { AmbassadorProfileTab } from "../components/tabs/AmbassadorProfileTab";
import { AmbassadorCatalogTab } from "../components/tabs/AmbassadorCatalogTab";
import { AmbassadorProspectsTab } from "../components/tabs/AmbassadorProspectsTab";
import { AmbassadorProjectsTab } from "../components/tabs/AmbassadorProjectsTab";
import { AmbassadorCommissionsTab } from "../components/tabs/AmbassadorCommissionsTab";
import { AmbassadorKitTab } from "../components/tabs/AmbassadorKitTab";
import { AmbassadorLeaderboardTab } from "../components/tabs/AmbassadorLeaderboardTab";
import { AmbassadorAddProspectModal } from "../components/modals/AmbassadorAddProspectModal";
import { AmbassadorWithdrawModal } from "../components/modals/AmbassadorWithdrawModal";
import { store } from "@/shared/state/store";
import { Button, Card, ConfirmDialog, EmptyState, Notice, useNotice } from "@/shared/ui";

interface AmbassadorDashboardPageProps {
  /** Conservé pour compatibilité ; les montants suivent la devise de l'en-tête (PriceDisplay). */
  currency?: "FCFA" | "EUR";
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
  onNavigateToPublic?: () => void;
}

/**
 * Espace ambassadeur : contenu de l'onglet actif uniquement. La navigation (barre latérale, titre)
 * est fournie par DashboardLayout via ROLE_MENUS.AMBASSADOR.
 */
export const AmbassadorDashboardPage: React.FC<AmbassadorDashboardPageProps> = (props) => {
  const {
    ambassadorAccount,
    accountStatus,
    accountMessage,
    applicationStatus,
    loadError,
    ambassadorCode,
    ambassadorName,
    referralLink,
    activeTab,
    setActiveTab,
    prospects,
    commissions,
    payouts,
    leaderboard,
    isLoading,
    kpis,
    fetchAmbassadorData,
  } = useAmbassador({ activeTab: props.activeTab, setActiveTab: props.setActiveTab });
  const { notify, noticeEl } = useNotice(5000);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<AmbassadorProspectDTO | null>(null);
  const [deleting, setDeleting] = useState<AmbassadorProspectDTO | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const openAdd = () => setAddOpen(true);

  if (accountStatus === "loading") {
    return (
      <Card>
        <EmptyState
          icon={<RefreshCw className="h-5 w-5 animate-spin" />}
          title="Chargement de votre espace ambassadeur…"
        />
      </Card>
    );
  }

  if (accountStatus !== "ready") {
    const pending = applicationStatus === "EN_ATTENTE" || applicationStatus === "COMPLEMENT_DEMANDE";
    return (
      <Card padding="lg">
        <EmptyState
          icon={pending ? <Clock3 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          title={
            accountStatus === "error"
              ? "Votre espace ambassadeur n'a pas pu être chargé"
              : pending
                ? "Candidature en cours d'étude"
                : "Vous n'êtes pas encore ambassadeur validé"
          }
          text={
            <>
              {accountMessage}
              {accountStatus === "not-ambassador" &&
                !applicationStatus &&
                " Déposez votre candidature depuis la page « Programme Ambassadeurs » : votre matricule, votre carte et votre QR code personnels seront créés à sa validation."}
            </>
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {accountStatus === "error" && (
                <Button variant="outline" onClick={fetchAmbassadorData} icon={<RefreshCw className="h-4 w-4" />}>
                  Réessayer
                </Button>
              )}
              {props.onNavigateToPublic && (
                <Button variant="secondary" onClick={props.onNavigateToPublic}>
                  Programme Ambassadeurs
                </Button>
              )}
            </div>
          }
        />
      </Card>
    );
  }

  const changeStatus = async (p: AmbassadorProspectDTO, status: string) => {
    const res = await ambassadorsApi.setProspectStatus(p.id, { status: status as never });
    if (res.ok) {
      notify("success", res.data?.message || "Étape mise à jour.");
      fetchAmbassadorData();
    } else notify("error", res.error || "L'étape n'a pas pu être mise à jour.");
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    const res = await ambassadorsApi.deleteProspect(deleting.id);
    setDeleteBusy(false);
    if (res.ok) {
      notify("success", res.data?.message || "Prospect supprimé.");
      setDeleting(null);
      fetchAmbassadorData();
    } else {
      notify("error", res.error || "Le prospect n'a pas pu être supprimé.");
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-5">
      {noticeEl ?? (loadError && <Notice tone="error">{loadError}</Notice>)}

      {activeTab === "overview" && (
        <AmbassadorOverviewTab
          ambassadorName={ambassadorName}
          ambassadorCode={ambassadorCode}
          kpis={kpis}
          prospects={prospects}
          referralLink={referralLink}
          isLoading={isLoading}
          setActiveTab={setActiveTab}
          onAddProspect={openAdd}
        />
      )}
      {activeTab === "profile" && (
        <AmbassadorProfileTab
          ambassadorCode={ambassadorCode}
          ambassadorName={ambassadorName}
          referralLink={referralLink}
          currentUser={store.currentUser}
          account={ambassadorAccount}
        />
      )}
      {activeTab === "catalog" && <AmbassadorCatalogTab referralLink={referralLink} />}
      {activeTab === "prospects" && (
        <AmbassadorProspectsTab
          prospects={prospects}
          isLoading={isLoading}
          onAddProspect={openAdd}
          onEdit={setEditing}
          onDelete={setDeleting}
          onChangeStatus={changeStatus}
        />
      )}
      {activeTab === "projects" && <AmbassadorProjectsTab commissions={commissions} isLoading={isLoading} />}
      {activeTab === "commissions" && (
        <AmbassadorCommissionsTab
          commissions={commissions}
          payouts={payouts}
          kpis={kpis}
          isLoading={isLoading}
          onWithdrawRequest={() => setWithdrawOpen(true)}
        />
      )}
      {activeTab === "kit" && (
        <AmbassadorKitTab
          ambassadorName={ambassadorName}
          ambassadorCode={ambassadorCode}
          referralLink={referralLink}
          notify={notify}
        />
      )}
      {activeTab === "leaderboard" && (
        <AmbassadorLeaderboardTab leaderboard={leaderboard} ambassadorCode={ambassadorCode} isLoading={isLoading} />
      )}

      <AmbassadorAddProspectModal
        open={addOpen || !!editing}
        prospect={editing}
        onClose={() => {
          setAddOpen(false);
          setEditing(null);
        }}
        onSuccess={(msg) => {
          setAddOpen(false);
          setEditing(null);
          notify("success", msg);
          fetchAmbassadorData();
        }}
      />
      <AmbassadorWithdrawModal
        open={withdrawOpen}
        availableFCFA={kpis.availableFCFA}
        onClose={() => setWithdrawOpen(false)}
        onSuccess={(msg) => {
          setWithdrawOpen(false);
          notify("success", msg);
          fetchAmbassadorData();
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Supprimer ce prospect ?"
        message={
          deleting
            ? `« ${deleting.companyName} » ne sera plus protégé à votre matricule : un autre ambassadeur pourra le déclarer.`
            : ""
        }
        confirmLabel="Supprimer"
        danger
        loading={deleteBusy}
      />
    </div>
  );
};
