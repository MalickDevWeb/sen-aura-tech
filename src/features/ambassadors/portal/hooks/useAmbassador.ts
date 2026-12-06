import { useCallback, useEffect, useState } from "react";
import { getSession } from "@/shared/shell";
import type { AmbassadorCommissionDTO, AmbassadorPayoutDTO, AmbassadorProspectDTO } from "@/services/api/contracts";
import {
  ambassadorLink,
  ambassadorsApi,
  type AmbassadorCommissionSummaryDTO,
  type AmbassadorLeaderboardRowDTO,
  type AmbassadorMeDTO,
} from "@/services/api/endpoints/ambassadors";
import { OPEN_PROSPECT_STATUSES, SIGNED_PROSPECT_STATUSES } from "../../constants/program";

export type AmbassadorTab =
  "overview" | "profile" | "catalog" | "prospects" | "projects" | "commissions" | "kit" | "leaderboard";

export type LeaderboardRow = AmbassadorLeaderboardRowDTO;

/**
 * Statut de la fiche ambassadeur du compte connecté (GET /api/ambassadors/me) :
 *  - loading : requête en cours ;
 *  - ready : matricule attribué (candidature validée) ;
 *  - not-ambassador : 404, pas (encore) d'ambassadeur validé pour ce compte (ou matricule suspendu) ;
 *  - error : serveur injoignable ou session expirée.
 */
export type AmbassadorAccountStatus = "loading" | "ready" | "not-ambassador" | "error";

export type AmbassadorAccount = AmbassadorMeDTO;

const EMPTY_SUMMARY: AmbassadorCommissionSummaryDTO = {
  totalEarnedFCFA: 0,
  pendingFCFA: 0,
  paidFCFA: 0,
  requestedFCFA: 0,
  availableForWithdrawalFCFA: 0,
};

export const useAmbassador = (props: { activeTab?: string; setActiveTab?: (tab: string) => void } = {}) => {
  const [account, setAccount] = useState<AmbassadorAccount | null>(null);
  const [accountStatus, setAccountStatus] = useState<AmbassadorAccountStatus>("loading");
  const [accountMessage, setAccountMessage] = useState("");
  const [applicationStatus, setApplicationStatus] = useState<string | null>(null);
  const ambassadorCode = account?.ambassadorCode || "";
  const ambassadorName = account?.fullName || getSession().user.fullName || "Ambassadeur";
  /** Lien public de vérification + parrainage : c'est lui qu'encode le QR code. */
  const referralLink = ambassadorCode ? ambassadorLink(ambassadorCode) : "";

  const [internalTab, setInternalTab] = useState<string>("overview");
  const activeTab = (props.activeTab || internalTab) as AmbassadorTab;
  const setActiveTab = props.setActiveTab || setInternalTab;

  const [prospects, setProspects] = useState<AmbassadorProspectDTO[]>([]);
  const [commissions, setCommissions] = useState<AmbassadorCommissionDTO[]>([]);
  const [payouts, setPayouts] = useState<AmbassadorPayoutDTO[]>([]);
  const [summary, setSummary] = useState<AmbassadorCommissionSummaryDTO>(EMPTY_SUMMARY);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchAmbassadorData = useCallback(async () => {
    setIsLoading(true);
    const me = await ambassadorsApi.me();
    const mine = me.ok ? (me.data?.ambassador ?? null) : null;
    setAccount(mine);
    if (!mine) {
      setAccountStatus(me.status === 404 ? "not-ambassador" : "error");
      setAccountMessage(me.error || "Votre espace ambassadeur n'a pas pu être chargé.");
      setApplicationStatus(me.data?.applicationStatus ?? null);
      setProspects([]);
      setCommissions([]);
      setPayouts([]);
      setSummary(EMPTY_SUMMARY);
      setLeaderboard([]);
      setIsLoading(false);
      return;
    }
    setAccountStatus("ready");
    setAccountMessage("");
    // Le serveur limite de toute façon prospects, commissions et retraits au matricule de la session.
    const [p, c, l] = await Promise.all([
      ambassadorsApi.myProspects(mine.ambassadorCode),
      ambassadorsApi.myCommissions(mine.ambassadorCode),
      ambassadorsApi.leaderboard(),
    ]);
    if (p.ok) setProspects(p.data?.prospects ?? []);
    if (c.ok) {
      setCommissions(c.data?.commissions ?? []);
      setPayouts(c.data?.payouts ?? []);
      setSummary(c.data?.summary ?? EMPTY_SUMMARY);
    }
    if (l.ok) setLeaderboard(l.data?.leaderboard ?? []);
    const failed = [p, c, l].find((r) => !r.ok);
    setLoadError(failed ? failed.error || "Une partie de vos données n'a pas pu être chargée." : null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void fetchAmbassadorData();
  }, [fetchAmbassadorData]);

  /** Relit seulement la fiche (GET /api/ambassadors/me), ex. après la photo de la carte : l'état suit le serveur. */
  const reloadAccount = useCallback(async () => {
    const me = await ambassadorsApi.me();
    if (me.ok && me.data?.ambassador) setAccount(me.data.ambassador);
  }, []);

  const kpis = {
    /** Solde que l'on peut demander en retrait (calculé par le serveur). */
    availableFCFA: summary.availableForWithdrawalFCFA,
    paidFCFA: summary.paidFCFA,
    /** Commissions en attente du paiement du client. */
    pendingFCFA: summary.pendingFCFA,
    /** Retraits demandés, en attente de versement. */
    requestedFCFA: summary.requestedFCFA,
    totalEarnedFCFA: summary.totalEarnedFCFA,
    prospectsCount: prospects.length,
    openCount: prospects.filter((p) => OPEN_PROSPECT_STATUSES.includes(p.status)).length,
    signedCount: prospects.filter((p) => SIGNED_PROSPECT_STATUSES.includes(p.status)).length,
  };

  return {
    ambassadorCode,
    ambassadorName,
    referralLink,
    /** Fiche ambassadeur du compte : "not-ambassador" = pas encore validé (afficher accountMessage). */
    ambassadorAccount: account,
    accountStatus,
    accountMessage,
    applicationStatus,
    loadError,
    activeTab,
    setActiveTab,
    prospects,
    commissions,
    payouts,
    leaderboard,
    isLoading,
    fetchAmbassadorData,
    reloadAccount,
    kpis,
  };
};

export type AmbassadorKpis = ReturnType<typeof useAmbassador>["kpis"];
