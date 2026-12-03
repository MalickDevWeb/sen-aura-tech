/**
 * Données et actions de l'espace Prestataire Pro, via `providerApi` (contrat : contract/domains/workspace.ts) :
 *   missions (ouvertes de sa spécialité + les siennes), stats, gains + retraits, réservations Marketplace,
 *   acceptation, étapes terrain, clôture, demande de retrait (plafonnée par le serveur), disponibilité.
 * Le serveur ne renvoie que les données du prestataire connecté : aucun filtre local par nom ou téléphone.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MyBookingDTO } from "@/services/api/contract/domains/shop.types";
import type {
  ProEarningsDTO,
  ProMissionDTO,
  ProMissionStatus,
  ProPayoutDTO,
  ProPayoutInput,
} from "@/services/api/contract/domains/workspace";
import type { ApiResult } from "@/services/api/transport/types";
import { providerApi } from "@/services/api/endpoints/provider";
import { marketplaceApi } from "@/services/api/endpoints/marketplace";
import type { FieldErrors } from "@/shared/validation";

export type MissionStatus = ProMissionStatus;
export type Mission = ProMissionDTO;
export type PayoutMethod = ProPayoutInput["paymentMethod"];

export const ACTIVE_STATUSES: MissionStatus[] = ["ACCEPTEE", "EN_ROUTE", "SUR_SITE", "TRAVAUX_EN_COURS"];

/** Villes et quartiers proposés pour les zones d'intervention. */
export const AVAILABLE_REGIONS = [
  "Dakar",
  "Almadies",
  "Plateau",
  "Sacré-Cœur",
  "Yoff",
  "Grand Yoff",
  "Ouakam",
  "Guédiawaye",
  "Pikine",
  "Rufisque",
  "Diamniadio",
  "Thiès",
  "Mbour",
  "Saly",
  "Saint-Louis",
  "Kaolack",
  "Touba",
  "Ziguinchor",
];

export type Feedback = { tone: "success" | "error"; text: string } | null;

/** Message affiché quand le serveur refuse l'accès (profil Prestataire Pro non actif). */
export const PRO_FORBIDDEN_MESSAGE =
  "Accès réservé aux prestataires pro actifs : votre profil Prestataire doit être validé par l'équipe SEN AURA TECH.";

/** Message d'erreur lisible d'un appel refusé (403 = profil non actif, sauf message explicite du serveur). */
export const proErrorMessage = (res: ApiResult<unknown>, fallback: string) =>
  res.status === 401
    ? "Votre session a expiré : reconnectez-vous."
    : res.error || (res.status === 403 ? PRO_FORBIDDEN_MESSAGE : fallback);

const EMPTY_EARNINGS: ProEarningsDTO = {
  totalEarnedFCFA: 0,
  paidOutFCFA: 0,
  pendingPayoutFCFA: 0,
  availableBalanceFCFA: 0,
};

export type PayoutResult = { ok: true; payout: ProPayoutDTO } | { ok: false; error: string; fieldErrors?: FieldErrors };

export const useProDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [missions, setMissions] = useState<Mission[]>([]);
  const [payouts, setPayouts] = useState<ProPayoutDTO[]>([]);
  const [earnings, setEarnings] = useState<ProEarningsDTO>(EMPTY_EARNINGS);
  const [bookings, setBookings] = useState<MyBookingDTO[]>([]);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const [stats, list, money, booked] = await Promise.all([
      providerApi.stats(),
      providerApi.missions(),
      providerApi.earnings(),
      marketplaceApi.myBookings(),
    ]);
    if (stats.ok) setIsOnline(stats.data?.stats?.isOnline === true);
    if (list.ok) setMissions(list.data?.missions ?? []);
    if (money.ok) {
      setEarnings(money.data?.earnings ?? EMPTY_EARNINGS);
      setPayouts(money.data?.payoutHistory ?? []);
    }
    // Réservations Marketplace où ce compte est le pro réservé (les siennes en tant que client sont exclues).
    if (booked.ok) setBookings((booked.data?.bookings ?? []).filter((b) => b.as === "PRO"));
    const failed = [stats, list, money, booked].find((r) => !r.ok);
    if (failed)
      setLoadError(
        proErrorMessage(failed, "Une partie de vos données n'a pas pu être chargée. Réessayez dans un instant."),
      );
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const availableMissions = useMemo(() => missions.filter((m) => m.status === "DISPONIBLE"), [missions]);
  const activeMissions = useMemo(() => missions.filter((m) => ACTIVE_STATUSES.includes(m.status)), [missions]);
  const completedMissions = useMemo(() => missions.filter((m) => m.status === "TERMINEE"), [missions]);

  const replaceMission = (mission?: Mission) => {
    if (mission) setMissions((prev) => prev.map((m) => (m.id === mission.id ? mission : m)));
  };

  const handleToggleOnline = async () => {
    const next = !isOnline;
    setActionLoading("online");
    const res = await providerApi.updateProfile({ isOnline: next });
    setActionLoading(null);
    if (!res.ok) {
      setFeedback({ tone: "error", text: proErrorMessage(res, "Votre disponibilité n'a pas pu être modifiée.") });
      return;
    }
    setIsOnline(res.data?.profile?.isOnline ?? next);
    setFeedback({
      tone: "success",
      text: next
        ? "Vous êtes disponible : les clients peuvent vous solliciter."
        : "Vous êtes indisponible : vous ne recevez plus de demandes.",
    });
  };

  const handleAcceptMission = async (missionId: string) => {
    setActionLoading(missionId);
    const res = await providerApi.acceptMission(missionId);
    setActionLoading(null);
    if (!res.ok) {
      setFeedback({ tone: "error", text: proErrorMessage(res, "La mission n'a pas pu être acceptée.") });
      // 409 : la mission a pu être prise par un autre prestataire → liste à jour.
      if (res.status === 409) void fetchData();
      return;
    }
    replaceMission(res.data?.mission);
    setFeedback({
      tone: "success",
      text: `Mission ${missionId} acceptée : elle apparaît dans vos interventions en cours.`,
    });
  };

  const handleUpdateStepStatus = async (missionId: string, status: "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS") => {
    setActionLoading(missionId);
    const res = await providerApi.updateMissionStatus(missionId, { status });
    setActionLoading(null);
    if (!res.ok) {
      setFeedback({ tone: "error", text: proErrorMessage(res, "Le statut n'a pas pu être mis à jour.") });
      return;
    }
    replaceMission(res.data?.mission);
    setFeedback({ tone: "success", text: "Statut de l'intervention mis à jour." });
  };

  /** Clôture : rapport et photo facultatifs (déjà validés par le formulaire, revalidés par le serveur). */
  const handleFinalizeMission = async (
    mission: Mission,
    input: { technicianReport?: string; completionPhoto?: string },
  ): Promise<{ ok: true } | { ok: false; error: string; fieldErrors?: FieldErrors }> => {
    setActionLoading(mission.id);
    const res = await providerApi.updateMissionStatus(mission.id, { status: "TERMINEE", ...input });
    setActionLoading(null);
    if (!res.ok) {
      const error = proErrorMessage(res, "La mission n'a pas pu être clôturée.");
      return { ok: false, error, fieldErrors: (res.data as any)?.fieldErrors };
    }
    replaceMission(res.data?.mission);
    setFeedback({
      tone: "success",
      text: `Mission ${mission.id} clôturée : sa rémunération est ajoutée à votre portefeuille.`,
    });
    void fetchData();
    return { ok: true };
  };

  /** Réservation Marketplace : accepter / refuser une demande, puis déclarer son avancement. */
  const handleBookingStatus = async (bookingId: string, status: "CONFIRMEE" | "EN_COURS" | "TERMINEE" | "ANNULEE") => {
    setActionLoading(`booking:${bookingId}`);
    const res = await providerApi.setBookingStatus(bookingId, { status });
    setActionLoading(null);
    if (!res.ok || !res.data?.booking) {
      setFeedback({ tone: "error", text: proErrorMessage(res, "La réservation n'a pas pu être mise à jour.") });
      if (res.status === 409) void fetchData();
      return;
    }
    const saved = res.data.booking;
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, ...saved, as: "PRO" } : b)));
    const label = {
      CONFIRMEE: "acceptée : le client est informé",
      ANNULEE: "refusée",
      EN_COURS: "démarrée",
      TERMINEE: "terminée",
    }[status];
    setFeedback({ tone: "success", text: `Réservation ${bookingId} ${label}.` });
  };

  /** Demande de retrait : le serveur vérifie le plafond (solde disponible) et l'enregistre « En attente ». */
  const requestPayout = async (input: ProPayoutInput): Promise<PayoutResult> => {
    const res = await providerApi.requestPayout(input);
    if (!res.ok)
      return {
        ok: false,
        error: proErrorMessage(res, "La demande de retrait n'a pas pu être enregistrée."),
        fieldErrors: (res.data as any)?.fieldErrors,
      };
    const payout = res.data!.payout;
    setPayouts((prev) => [payout, ...prev]);
    if (res.data?.earnings) setEarnings(res.data.earnings);
    return { ok: true, payout };
  };

  return {
    loading,
    loadError,
    reload: fetchData,
    missions,
    availableMissions,
    activeMissions,
    completedMissions,
    payouts,
    earnings,
    bookings,
    isOnline,
    actionLoading,
    feedback,
    setFeedback,
    handleToggleOnline,
    handleAcceptMission,
    handleUpdateStepStatus,
    handleFinalizeMission,
    requestPayout,
    handleBookingStatus,
  };
};

export type ProDashboardState = ReturnType<typeof useProDashboard>;
