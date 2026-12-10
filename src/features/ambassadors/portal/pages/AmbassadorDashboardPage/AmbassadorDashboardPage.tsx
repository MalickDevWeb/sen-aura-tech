import React, { useState } from "react";
import { getSession } from "@/shared/shell";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { useAmbassador } from "../../hooks/useAmbassador";
import { AmbassadorOverviewTab } from "../../components/tabs/AmbassadorOverviewTab";
import { AmbassadorProfileTab } from "../../components/tabs/AmbassadorProfileTab";
import { AmbassadorCatalogTab } from "../../components/tabs/AmbassadorCatalogTab";
import { AmbassadorProspectsTab } from "../../components/tabs/AmbassadorProspectsTab";
import { AmbassadorProjectsTab } from "../../components/tabs/AmbassadorProjectsTab";
import { AmbassadorCommissionsTab } from "../../components/tabs/AmbassadorCommissionsTab";
import { AmbassadorKitTab } from "../../components/tabs/AmbassadorKitTab";
import { AmbassadorLeaderboardTab } from "../../components/tabs/AmbassadorLeaderboardTab";
import { AmbassadorAddProspectModal } from "../../components/modals/AmbassadorAddProspectModal";
import { AmbassadorWithdrawModal } from "../../components/modals/AmbassadorWithdrawModal";
import { ConfirmDialog, Notice, runBatchAction, useNotice } from "@/shared/ui";
import { AccountStatusCard } from "./AccountStatusCard";

export interface AmbassadorDashboardPageProps {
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
    reloadAccount,
  } = useAmbassador({ activeTab: props.activeTab, setActiveTab: props.setActiveTab });
  const { notify, noticeEl } = useNotice(5000);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<AmbassadorProspectDTO | null>(null);
  const [deleting, setDeleting] = useState<AmbassadorProspectDTO | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState<{ rows: AmbassadorProspectDTO[]; clear: () => void } | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const openAdd = () => setAddOpen(true);

  if (accountStatus !== "ready") {
    return (
      <AccountStatusCard
        accountStatus={accountStatus}
        accountMessage={accountMessage}
        applicationStatus={applicationStatus}
        onRetry={fetchAmbassadorData}
        onNavigateToPublic={props.onNavigateToPublic}
      />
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
          currentUser={getSession().user}
          account={ambassadorAccount}
          onPhotoSaved={reloadAccount}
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
          onBulkDelete={(rows, clear) => setBulkDeleting({ rows, clear })}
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
        onBalanceChanged={() => void fetchAmbassadorData()}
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
      <ConfirmDialog
        open={!!bulkDeleting} onClose={() => setBulkDeleting(null)} danger loading={deleteBusy}
        title={`Supprimer ${bulkDeleting?.rows.length ?? 0} prospect(s) ?`}
        message="Les prospects sélectionnés ne seront plus protégés à votre matricule." confirmLabel="Supprimer"
        onConfirm={async () => {
          if (!bulkDeleting) return;
          setDeleteBusy(true);
          const res = await runBatchAction(bulkDeleting.rows, (p) => ambassadorsApi.deleteProspect(p.id));
          setDeleteBusy(false);
          notify(res.failed > 0 ? "error" : "success", res.failed > 0 ? `${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}` : `${res.succeeded} prospect(s) supprimé(s).`);
          bulkDeleting.clear(); setBulkDeleting(null); fetchAmbassadorData();
        }}
      />
    </div>
  );
};
